import {
  projects as projectData,
  type Project,
  type ProjectSlug,
} from "@/data/projects";
import { site } from "@/data/site";
import { getAdjacent } from "./adjacent";
import { getBuildInputs } from "./build-inputs";
import { getBuildLog, type BuildLogEntry } from "./build-log";
import {
  buildCaseContent,
  paletteFor,
  type CaseContent,
  type CaseSection,
} from "./case-page";
import type { PaintingPalette } from "./painting-palettes";
import { withoutProtocol } from "./contact";
import {
  getProjectFiles,
  type Picture,
  type ProjectPreview,
  type WalkthroughFilms,
} from "./project-files";

export type {
  BuildLogEntry,
  CaseSection,
  PaintingPalette,
  Picture,
  ProjectSlug,
  ProjectPreview,
};

/**
 * The project layer hands out only what is ready to show: a project view
 * (`ProjectView`) and a whole case page (`CasePage`). The raw `Project` from
 * src/data/projects.ts stays in here and in the layer's own modules, so no
 * part of the site can read raw fields and build its own variant. A caller
 * that needs something new of a project gets a new field in the view.
 */

const projects: Project[] = (() => {
  const { endedForTest, newProjectForTest } = getBuildInputs();
  const listed: Project[] = newProjectForTest
    ? [newProjectForTest, ...projectData]
    : projectData;
  if (!endedForTest) return listed;
  return listed.map((project) =>
    project.slug === endedForTest
      ? { ...project, siteStatus: "ended" as const }
      : project,
  );
})();

/**
 * The slug of the featured project: `featuredProject` in src/data/site.ts.
 * This is the only place that reads that line.
 */
function featuredSlug(): ProjectSlug {
  // Only in the tests' own build to out-featured/: it stands in for a
  // changed line. The type cannot check it, so `getProject` stops the build
  // if it names no project.
  const { featuredForTest } = getBuildInputs();
  if (featuredForTest) return featuredForTest as ProjectSlug;
  return site.featuredProject;
}

/** Newest year first; keep original order within the same year. */
function getProjectsNewestFirst(): Project[] {
  return [...projects].sort((a, b) => b.year - a.year);
}

/** Every project, newest first: the project archive's order. */
export function getAllProjects(): ProjectView[] {
  return getProjectsNewestFirst().map(toProjectView);
}

export function getProjectsInProgress(): ProjectView[] {
  return getAllProjects().filter((project) => project.isNew);
}

/**
 * The projects under the featured one on the start page: newest first,
 * without the featured project, so that the page shows `homeProjectCount`
 * projects in all.
 */
export function getHomeProjects(): ProjectView[] {
  const featured = featuredSlug();
  return getProjectsNewestFirst()
    .filter((project) => project.slug !== featured)
    .slice(0, site.homeProjectCount - 1)
    .map(toProjectView);
}

/** The project `featuredProject` in src/data/site.ts points at. */
export function getFeaturedProject(): ProjectView {
  return getProject(featuredSlug());
}

/** A recorded walkthrough, ready to play: the files plus what happens when. */
export type Walkthrough = WalkthroughFilms & {
  /** Seconds */
  duration: number;
  steps: WalkthroughStep[];
};

export type WalkthroughStep = {
  /** The second the step starts */
  at: number;
  text: string;
};

/**
 * The project's recorded walkthrough, or null when it has none (the caller
 * then shows the project's screenshot).
 */
function getProjectWalkthrough(
  project: Project,
  films: WalkthroughFilms | null,
): Walkthrough | null {
  if (!project.walkthrough || !films) return null;
  return {
    ...films,
    duration: project.walkthrough.duration,
    steps: project.walkthrough.steps.map(([at, text]) => ({ at, text })),
  };
}

/**
 * What stands in a browser window's address bar for the project:
 * "andaluscalendar.com", or the project's name when it has no live site.
 */
function getProjectHost(project: Project): string {
  if (!project.siteUrl) return project.name;
  return withoutProtocol(project.siteUrl).replace(/\/.*$/, "");
}

/**
 * True when the customer has closed the project's site, so the button to it
 * must not be a link. This is the one answer for the whole site:
 *  1. `siteStatus: "ended"` on the project in src/data/projects.ts always wins.
 *  2. Otherwise the link check decides: ended only when the domain does not
 *     exist or answers 404 or 410. Unknown (timeout, 5xx …) is not ended.
 *     Hostinger's build has no check file, so there only rule 1 applies.
 */
function hasEndedSite(project: Project): boolean {
  if (project.siteStatus === "ended") return true;
  const { checkedSites } = getBuildInputs();
  if (!project.siteUrl) return false;
  return checkedSites[project.siteUrl]?.status === "ended";
}

/**
 * The project a slug in src/data names. The type only lets through slugs
 * that are in src/data/projects.ts, so there is always a project.
 */
export function getProject(slug: ProjectSlug): ProjectView {
  const project = projects.find((candidate) => candidate.slug === slug);
  if (!project) throw new Error(`No project with the slug "${slug}"`);
  return toProjectView(project);
}

/**
 * Where a project's live site stands, as one value: live at an address, ended
 * by the customer, or no site at all. Asking for this instead of reading
 * `siteUrl` means no caller can forget to ask whether the site has ended.
 */
export type ProjectSite =
  | { state: "live"; url: string }
  | { state: "ended" }
  | { state: "none" };

/** The state of the project's live site. See `hasEndedSite` for "ended". */
function getProjectSite(project: Project): ProjectSite {
  if (!project.siteUrl) return { state: "none" };
  if (hasEndedSite(project)) return { state: "ended" };
  return { state: "live", url: project.siteUrl };
}

/**
 * A project as a visitor sees it, put together in one place: where its case
 * page is, what stands in the address bar, its site, its code, its pictures
 * and its facts. Every file path is already versioned with `asset()`, so the
 * value can go straight into the HTML or to a client component.
 */
export type ProjectView = {
  slug: string;
  name: string;
  year: number;
  tagline: string;
  /** The project's case page */
  caseHref: string;
  /** The text in a browser window's address bar, see `getProjectHost` */
  host: string;
  site: ProjectSite;
  /** Empty when the project has no public code */
  githubUrl: string;
  preview: ProjectPreview | null;
  image: Picture | null;
  isNew: boolean;
  landscape: PaintingPalette;
  /** The recorded walkthrough with versioned files, or null without one */
  walkthrough: Walkthrough | null;
  facts: {
    /** The project's tags: "Next.js · Tailwind · Lokalt" */
    type: string;
    /** The project's stack: "Next.js · TypeScript · Tailwind CSS" */
    builtWith: string;
  };
  /** The year and the tags on one line: "2026 · Next.js · Tailwind · Lokalt" */
  yearAndType: string;
  /** The first two of the stack: what the project is mainly built with */
  mainStack: string[];
  buildLog: BuildLogEntry[];
};

/** The one place a project is put together for a page. */
function toProjectView(project: Project): ProjectView {
  const files = getProjectFiles(project);
  return {
    slug: project.slug,
    name: project.name,
    year: project.year,
    tagline: project.tagline,
    caseHref: `/projects/${project.slug}`,
    host: getProjectHost(project),
    site: getProjectSite(project),
    githubUrl: project.githubUrl,
    preview: files.preview,
    image: files.image ? { src: files.image, alt: project.imageAlt ?? "" } : null,
    isNew: !files.image,
    landscape: paletteFor(
      getProjectsNewestFirst().findIndex(({ slug }) => slug === project.slug),
    ),
    walkthrough: getProjectWalkthrough(project, files.films),
    facts: {
      type: project.tags.join(" · "),
      builtWith: project.stack.join(" · "),
    },
    yearAndType: [project.year, ...project.tags].join(" · "),
    mainStack: project.stack.slice(0, 2),
    buildLog: getBuildLog(project),
  };
}

/**
 * Everything the project's case page (/projects/<slug>) shows, in one value:
 * the project's view, the page's own content (see src/lib/case-page.ts) and
 * the projects before and after it in the archive's order.
 */
export type CasePage = CaseContent & {
  project: ProjectView;
  prev: ProjectView | null;
  next: ProjectView | null;
};

/**
 * The case page for a slug from outside the code, such as a page address, or
 * undefined when no project has it. The project's place in the archive's
 * order gives its neighbours and picks the landscape behind the first
 * picture, so neighbouring pages get different ones.
 */
export function getCasePage(slug: string): CasePage | undefined {
  const ordered = getProjectsNewestFirst();
  const position = ordered.findIndex((project) => project.slug === slug);
  if (position === -1) return undefined;
  const project = ordered[position];
  const { prev, next } = getAdjacent(ordered, slug);
  return {
    ...buildCaseContent(project, position),
    project: toProjectView(project),
    prev: prev && toProjectView(prev),
    next: next && toProjectView(next),
  };
}

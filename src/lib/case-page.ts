import type { MediaSectionCopy, Project } from "@/data/projects";
import { site } from "@/data/site";
import type { BuildLogEntry } from "./build-log";
import { getProjectFiles, type Picture } from "./project-files";

/** The texts every section starts with. */
type SectionTop = {
  label: string;
  heading: string;
  /** Left out when the section has no text under its heading */
  support?: string;
};

/** One part of the case page. Their order in `sections` is the page's order. */
export type CaseSection = SectionTop &
  (
    | { kind: "stack"; items: string[] }
    | {
        kind: "duo";
        challenge: { title: string; points: string[] } | null;
        solution: { title: string; points: string[] } | null;
      }
    | { kind: "results"; paragraphs: string[] }
    | { kind: "numbers"; items: { value: string; label: string }[] }
    /** The parts of the system as boxes in a row, and a link to the code */
    | {
        kind: "flow";
        steps: { name: string; text: string; builtWith: string }[];
        link: { name: string; href: string } | null;
      }
    /** Who may do what. A cell is false when the role may not do it. */
    | {
        kind: "roles";
        /** The heading of the first column */
        action: string;
        roles: string[];
        rows: { action: string; cells: (string | false)[] }[];
        /** The word shown in a cell that is false */
        no: string;
        note?: string;
      }
    | {
        kind: "video";
        video: { src: string; poster: string; alt: string; controls?: false };
      }
    /** A picture beside its text; `flip` puts the text first on wide screens */
    | { kind: "row"; support: string; picture: Picture; flip: boolean }
    | { kind: "phones"; pictures: Picture[] }
    | { kind: "fullPage"; picture: Picture }
    | { kind: "gallery"; pictures: Picture[] }
    | {
        kind: "buildLog";
        entries: BuildLogEntry[];
        latest: string;
        showOlder: string;
      }
  );

/** The case page's own content: everything on it but the project views. */
export type CaseContent = {
  /** The page's title and description for search engines and share previews */
  seo: { title: string; description: string };
  /** The line above the name: client · role · year, without the empty parts */
  facts: string;
  /** The first paragraph of the overview, shown under the tagline */
  summary?: string;
  hero: Picture | null;
  sections: CaseSection[];
};

/** The project's own texts for a section, else the shared ones. */
function sectionTexts(
  own: MediaSectionCopy | undefined,
  shared: { eyebrow: string; heading: string },
): { label: string; heading: string } {
  return {
    label: own?.eyebrow ?? shared.eyebrow,
    heading: own?.heading ?? shared.heading,
  };
}

export function buildCaseContent(
  project: Project,
  buildLog: BuildLogEntry[],
): CaseContent {
  const { detail } = project;
  const media = getProjectFiles(project).caseMedia;
  const text = site.projectPage;
  const sections: CaseSection[] = [
    {
      kind: "stack",
      label: text.stack.label,
      heading: text.stack.heading,
      items: project.stack,
    },
  ];

  if (detail.numbers) {
    sections.push({
      kind: "numbers",
      label: detail.numbers.eyebrow,
      heading: detail.numbers.heading,
      items: detail.numbers.items,
    });
  }

  if (detail.flow) {
    sections.push({
      kind: "flow",
      label: detail.flow.eyebrow,
      heading: detail.flow.heading,
      support: detail.flow.support,
      steps: detail.flow.steps,
      link: detail.flow.link ?? null,
    });
  }

  if (detail.challenge || detail.solution) {
    sections.push({
      kind: "duo",
      label: text.duo.label,
      heading: text.duo.heading,
      challenge: detail.challenge
        ? { title: text.duo.challenge, points: detail.challenge }
        : null,
      solution: detail.solution
        ? { title: text.duo.solution, points: detail.solution }
        : null,
    });
  }

  if (detail.roles) {
    sections.push({
      kind: "roles",
      label: detail.roles.eyebrow,
      heading: detail.roles.heading,
      support: detail.roles.support,
      action: text.roles.action,
      roles: detail.roles.roles,
      rows: detail.roles.rows,
      no: text.roles.no,
      note: detail.roles.note,
    });
  }

  if (detail.results) {
    sections.push({
      kind: "results",
      label: text.results.label,
      heading: text.results.heading,
      paragraphs: detail.results,
    });
  }

  if (media?.video) {
    sections.push({
      kind: "video",
      ...sectionTexts(media.videoCopy, text.video),
      support: media.videoCopy?.support,
      video: media.video,
    });
  }

  if (media?.feature) {
    sections.push({
      kind: "row",
      label: text.feature.eyebrow,
      heading: text.feature.heading,
      support: media.feature.alt,
      picture: media.feature,
      flip: false,
    });
  }

  if (media && media.mobile.length > 0) {
    sections.push({
      kind: "phones",
      label: text.mobile.eyebrow,
      heading: text.mobile.heading,
      support: text.mobile.support,
      pictures: media.mobile,
    });
  }

  if (media?.desktop) {
    sections.push({
      kind: "row",
      ...sectionTexts(media.desktopCopy, text.desktop),
      support: media.desktopCopy?.support ?? media.desktop.alt,
      picture: media.desktop,
      flip: true,
    });
  }

  if (media?.fullPage) {
    sections.push({
      kind: "fullPage",
      ...sectionTexts(media.fullPageCopy, text.fullPage),
      support: media.fullPageCopy?.support ?? text.fullPage.support,
      picture: media.fullPage,
    });
  }

  if (media?.gallery && media.gallery.length > 0) {
    sections.push({
      kind: "gallery",
      ...sectionTexts(media.galleryCopy, text.gallery),
      support: media.galleryCopy?.support,
      pictures: media.gallery,
    });
  }

  if (media?.closing) {
    sections.push({
      kind: "row",
      ...sectionTexts(media.closingCopy, text.feature),
      support: media.closingCopy?.support ?? media.closing.alt,
      picture: media.closing,
      flip: false,
    });
  }

  if (buildLog.length > 0) {
    sections.push({
      kind: "buildLog",
      label: text.buildLog.label,
      heading: text.buildLog.heading,
      support: text.buildLog.support,
      entries: buildLog,
      latest: text.buildLog.latest,
      showOlder: text.buildLog.showOlder,
    });
  }

  const facts = [detail.client, detail.role, String(project.year)]
    .filter(Boolean)
    .join(" · ");

  return {
    seo: {
      title: detail.seo.title ?? project.name,
      description: detail.seo.description,
    },
    facts,
    summary: detail.overview[0] || undefined,
    hero: media?.hero ?? null,
    sections,
  };
}

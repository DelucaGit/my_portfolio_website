import type {
  IdeaSketch,
  IdeaSteps,
  IdeaThatBecameAProject,
} from "@/data/ideas";
import { site } from "@/data/site";
import { getBuildInputs, type IdeaEntry } from "./build-inputs";
import { getProject, type ProjectSlug } from "./projects";

export type IdeaView = {
  slug: string;
  name: string;
  sentence: string;
  href: string;
};

export type { IdeaSteps };

/** A sketch of an idea's user interface: which one, and its texts. */
export type IdeaSketchView = IdeaSketch & { slug: string };

export type IdeaPart = {
  heading: string;
  text: string;
  steps?: IdeaSteps;
};

export type IdeaPage = IdeaView & {
  parts: IdeaPart[];
  sketch?: IdeaSketchView;
};

export type IdeaForward = {
  name: string;
  href: string;
};

type IdeaData = Exclude<IdeaEntry, IdeaThatBecameAProject>;

function becameProject(idea: IdeaEntry): idea is IdeaThatBecameAProject {
  return idea.becameProject === true;
}

const { ideas } = getBuildInputs();

const openIdeas = ideas.filter(
  (idea): idea is IdeaData => !becameProject(idea),
);

function slugsThatBecameProjects(): ProjectSlug[] {
  return ideas.filter(becameProject).map((idea) => idea.slug);
}

function toIdeaView(idea: IdeaData): IdeaView {
  return {
    slug: idea.slug,
    name: idea.name,
    sentence: idea.sentence,
    href: `/ideer/${idea.slug}`,
  };
}

function toIdeaPage(idea: IdeaData): IdeaPage {
  const { parts } = site.ideaPage;
  return {
    ...toIdeaView(idea),
    parts: [
      { heading: parts.what, text: idea.what, steps: idea.steps },
      { heading: parts.why, text: idea.why },
      { heading: parts.how, text: idea.how },
    ],
    ...(idea.sketch ? { sketch: { slug: idea.slug, ...idea.sketch } } : {}),
  };
}

export function getIdeas(): IdeaView[] {
  return openIdeas.map(toIdeaView);
}

export function getIdeaPage(slug: string): IdeaPage | undefined {
  const idea = openIdeas.find((candidate) => candidate.slug === slug);
  return idea && toIdeaPage(idea);
}

export function getIdeaAddresses(): string[] {
  return [...openIdeas.map((idea) => idea.slug), ...slugsThatBecameProjects()];
}

export function getIdeaForward(slug: string): IdeaForward | undefined {
  const projectSlug = slugsThatBecameProjects().find(
    (candidate) => candidate === slug,
  );
  if (!projectSlug) return undefined;
  const project = getProject(projectSlug);
  return { name: project.name, href: `${project.caseHref}/` };
}


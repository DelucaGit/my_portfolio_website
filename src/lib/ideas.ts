import { ideas, type IdeaThatBecameAProject } from "@/data/ideas";
import { site } from "@/data/site";
import { getBuildInputs } from "./build-inputs";
import { getProject, type ProjectSlug } from "./projects";

export type IdeaView = {
  slug: string;
  name: string;
  sentence: string;
  href: string;
};

export type IdeaPart = {
  heading: string;
  text: string;
};

export type IdeaPage = IdeaView & {
  parts: IdeaPart[];
};

export type IdeaForward = {
  name: string;
  href: string;
};

type IdeaEntry = (typeof ideas)[number];
type IdeaData = Exclude<IdeaEntry, IdeaThatBecameAProject>;

function becameProject(idea: IdeaEntry): idea is IdeaThatBecameAProject {
  return idea.becameProject === true;
}

const openIdeas = ideas.filter(
  (idea): idea is IdeaData => !becameProject(idea),
);

function slugsThatBecameProjects(): ProjectSlug[] {
  const { forwardedIdeaForTest } = getBuildInputs();
  const marked = ideas.filter(becameProject).map((idea) => idea.slug);
  return forwardedIdeaForTest
    ? [...marked, forwardedIdeaForTest as ProjectSlug]
    : marked;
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
      { heading: parts.what, text: idea.what },
      { heading: parts.why, text: idea.why },
      { heading: parts.how, text: idea.how },
    ],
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

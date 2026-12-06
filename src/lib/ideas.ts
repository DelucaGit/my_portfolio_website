import type { IdeaSteps, IdeaThatBecameAProject } from "@/data/ideas";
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

export type IdeaPart = {
  heading: string;
  text: string;
  steps?: IdeaSteps;
};

/** A link from an idea page to the idea's prototype. */
export type IdeaPrototypeLink = {
  href: string;
  /** One sentence that says what the prototype shows. */
  text: string;
};

export type IdeaPage = IdeaView & {
  parts: IdeaPart[];
  prototype?: IdeaPrototypeLink;
};

/** What the prototype page of an idea shows around the prototype itself. */
export type IdeaPrototypePage = {
  slug: string;
  name: string;
  /** One sentence that says what the prototype shows. */
  text: string;
  href: string;
  /** The idea page, to go back to. */
  ideaHref: string;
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

function prototypeHref(idea: IdeaData): string {
  return `/ideer/${idea.slug}/prototyp`;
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
    ...(idea.prototype
      ? { prototype: { href: prototypeHref(idea), text: idea.prototype } }
      : {}),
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

/** The ideas that have a prototype page, by slug. */
export function getPrototypeAddresses(): string[] {
  return openIdeas.filter((idea) => idea.prototype).map((idea) => idea.slug);
}

export function getIdeaPrototypePage(
  slug: string,
): IdeaPrototypePage | undefined {
  const idea = openIdeas.find((candidate) => candidate.slug === slug);
  if (!idea?.prototype) return undefined;
  return {
    slug: idea.slug,
    name: idea.name,
    text: idea.prototype,
    href: prototypeHref(idea),
    ideaHref: toIdeaView(idea).href,
  };
}

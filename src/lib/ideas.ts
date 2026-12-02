import { ideas } from "@/data/ideas";
import { site } from "@/data/site";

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

type IdeaData = (typeof ideas)[number];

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
  return ideas.map(toIdeaView);
}

export function getIdeaPage(slug: string): IdeaPage | undefined {
  const idea = ideas.find((candidate) => candidate.slug === slug);
  return idea && toIdeaPage(idea);
}

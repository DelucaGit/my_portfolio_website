import type { Page } from "@playwright/test";
import { ideas, type Idea } from "@/data/ideas";

export type { Idea };

export const IDEAS_PAGE = "/ideer/";

export function allIdeas(): Idea[] {
  return ideas.flatMap((idea) => (idea.becameProject ? [] : [idea]));
}

export function ideaPage(idea: Idea): string {
  return `${IDEAS_PAGE}${idea.slug}/`;
}

export function ideaList(page: Page) {
  return page.getByRole("main").getByRole("list", { name: "Idéer" });
}

export function prototypePage(idea: Idea): string {
  return `${ideaPage(idea)}prototyp/`;
}

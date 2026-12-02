import type { ProjectSlug } from "./projects";

export type Idea = {
  slug: string;
  name: string;
  sentence: string;
  what: string;
  why: string;
  how: string;
  becameProject?: never;
};

export type IdeaThatBecameAProject = {
  slug: ProjectSlug;
  becameProject: true;
};

type NotAProjectSlug<Slug extends string> = Slug extends ProjectSlug
  ? never
  : Slug;

function defineIdeas<Slug extends string>(
  list: (
    | (Idea & { slug: Slug & NotAProjectSlug<Slug> })
    | IdeaThatBecameAProject
  )[],
) {
  return list;
}

export const ideas = defineIdeas([
  {
    slug: "matlistan",
    name: "Matlistan",
    sentence:
      "En delad inköpslista som lär sig vad hushållet brukar köpa och sorterar den efter butikens gångar.",
    what: "Matlistan är en inköpslista som flera i samma hushåll skriver i samtidigt. Den kommer ihåg vad ni brukar köpa, föreslår det som snart tar slut och ordnar listan efter hur butiken ni handlar i är uppbyggd, så att man går ett varv och inte fram och tillbaka.",
    why: "Hemma skriver vi listor på tre ställen och glömmer ändå mjölken. De appar som finns är antingen för enkla eller fulla av reklam och recept jag inte bett om. Jag vill bygga något litet som löser just det här, och samtidigt lära mig hur man får data att synka mellan flera telefoner utan att något försvinner.",
    how: "En webbapp i Next.js som går att lägga på hemskärmen och fungerar utan nät i butiken. Listan sparas lokalt och synkas via Supabase när det finns uppkoppling. Förslagen bygger först på enkla regler, hur ofta en vara köps, innan jag provar något smartare. Jag börjar med en lista och en butik och testar den hemma i några veckor innan jag lägger till mer.",
  },
]);

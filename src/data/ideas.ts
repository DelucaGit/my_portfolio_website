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
    slug: "docklink",
    name: "Docklink",
    sentence:
      "Ett skrivbordsprogram där jag mergar en pull request på GitHub och ser deployen på Hostinger på samma ställe.",
    what: "Docklink samlar GitHub och Hostinger i ett fönster. Jag ser mina öppna pull requests, kan merga dem och ser direkt hur deployen på Hostinger går, utan att hoppa mellan flikar i webbläsaren.",
    why: "Varje gång jag publicerar något skiftar jag mellan GitHub och Hostinger. Först mergar jag, sedan byter jag flik och väntar på att sajten ska byggas om. Det är små steg, men de blir många, och det är lätt att missa att en deploy gick fel. Jag vill se hela vägen från merge till publicerad sajt på ett ställe.",
    how: "En backend i Java sköter anropen till GitHubs och Hostingers API:er. Gränssnittet byggs i React eller Next.js, och det blir troligen ett skrivbordsprogram. Nycklarna som loggar in mot tjänsterna sparas i Windows egen lagring för inloggningsuppgifter, så att de aldrig ligger i klartext. Jag börjar med att ta reda på vad Hostingers API visar om en deploy, och bygger sedan det minsta som fungerar: en lista med pull requests och en statusrad för deployen.",
  },
  {
    slug: "trip-plan",
    name: "Trip Plan",
    sentence:
      "En webbplats där jag ser flyget och tåget till flygplatsen tillsammans, innan jag bokar något.",
    what: "Trip Plan visar flygresan och tågresan till flygplatsen på ett ställe. Jag ser vilka tåg som faktiskt går och när jag måste åka hemifrån för att hinna med planet, innan jag bestämmer mig för resan.",
    why: "Jag brukar boka flygbiljetten först. När jag sedan ska boka tåget till flygplatsen märker jag att flera avgångar är inställda och att jag måste åka väldigt tidigt för att hinna. Då är flyget redan betalt. Jag vill se båda delarna innan jag bokar, så att jag kan välja ett flyg som passar med tåget.",
    how: "Gränssnittet byggs i Next.js och en backend i Java hämtar uppgifterna om flyg och tåg. Troligen behövs ingen databas, eftersom man inte skapar något konto och ingenting sparas. Sidan hjälper bara till att planera en resa. Det svåra är flyginformationen. Många leverantörer lämnar inte ut avgångar och priser utan tillstånd, ofta bara till den som blir affiliate. Därför börjar jag med att ta reda på vilka flyg-API:er jag kan få tillgång till och på vilka villkor. Sedan bygger jag det minsta som fungerar: ett flyg och de tåg som når flygplatsen i tid.",
  },
  {
    slug: "podium",
    name: "Podium",
    sentence:
      "En app där jag skriver ett tal steg för steg med hjälp av AI, från ämne och mål till färdigt manus.",
    what: "Podium leder mig genom ett tal i fasta steg, med en knapp för varje. Först bestämmer jag hur långt talet ska vara. Sedan hjälper AI:n mig att formulera ämnet, syftet och vad publiken ska ta med sig, välja tre eller fyra huvudpunkter och hitta bevis och argument för varje punkt. Det är talets skelett. Därifrån fyller vi på resten tills jag har ett färdigt manus som jag kan läsa direkt. Till sist läser en annan AI talet som en person i publiken och säger vad som gick fram.",
    why: "Jag håller tal ett par gånger i månaden. Varje gång skriver jag samma instruktioner till en AI och klistrar text mellan chatten och dokumentet. Jag vill ha allt på ett ställe och ett tydligt arbetsflöde, så att jag trycker på en knapp i stället för att skriva om samma prompt. Jag bygger den för mig själv, men den kan bli något för andra som håller tal.",
    how: "Podium börjar som en webbapp som körs på min egen dator och kan bli ett skrivbordsprogram senare. Talen sparas hos mig, och bara det jag ber AI:n om hjälp med skickas vidare. Om backend skrivs i Java eller Python är inte bestämt. Det svåra är bevisen. En AI kan hitta på citat och siffror, så varje bevis ska ha en källa i en källförteckning, och jag granskar dem alltid själv innan de hamnar i talet. Därför börjar jag med att ta reda på hur väl AI:n hittar bevis med riktiga källor. Sedan bygger jag det minsta som fungerar: tidsram, ämne, mål och huvudpunkter, alltså ett skelett utan bevis.",
  },
]);

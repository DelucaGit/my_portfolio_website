import type { ProjectSlug } from "./projects";

export type IdeaStep = {
  name: string;
  text: string;
};

export type IdeaSteps = {
  caption: string;
  steps: IdeaStep[];
  exception?: IdeaStep;
};

export type Idea = {
  slug: string;
  name: string;
  sentence: string;
  what: string;
  steps?: IdeaSteps;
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
  {
    slug: "roster",
    name: "Roster",
    sentence:
      "Ett verktyg där en arbetsgivare i bevakningsbranschen får ett färdigt månadsschema för sina anställda på några sekunder.",
    what: "Roster lägger schemat för ett kontor i bevakningsbranschen. De som har heltid i avtalet har ett fast schema, antingen fasta veckodagar eller en rotation, och Roster rullar fram det ett kvartal i taget. Alla andra får sitt schema en månad i taget, och det är där arbetet ligger. Varje månad tar Roster de pass som inte är bemannade, till exempel för att någon är ledig, och delar ut dem i en fast ordning. Först får de som har avtal sina avtalstimmar. Sedan fylls de på upp till ett tak som schemaläggaren har satt. Sist går de pass som är kvar till behovsanställda. Den som har haft passet förut går före, och därefter den som har längst erfarenhet. Schemaläggaren kan också markera att en ny person ska läras upp på ett pass, och då går den personen först. Ingen får ett pass utan rätt behörighet eller utan tillräcklig vila. Finns det ingen som får ta passet lämnas det tomt och markeras, så att schemaläggaren ser var det saknas folk och kan lägga in någon för hand.",
    steps: {
      caption: "Ordningen som Roster delar ut månadens pass i",
      steps: [
        { name: "Heltid i avtalet", text: "fast schema som rullas fram" },
        { name: "Avtal utan heltid", text: "upp till avtalstimmarna" },
        { name: "Samma personer igen", text: "påfyllning upp till taket" },
        { name: "Behovsanställda", text: "de pass som är kvar" },
      ],
      exception: {
        name: "Obemannat pass",
        text: "markeras för schemaläggaren",
      },
    },
    why: "Jag jobbar som väktare och har jobbat som värdetransportör. Schemat för nästa månad ska komma senast sex dagar före månadsskiftet. Ibland kommer det tidigare, och då känns det sent de månader det kommer först vid gränsen. När kollegor frågade varför det tar tid berättade min chef att kontoret har ungefär 1 500 timmar i månaden att dela ut. De fördelas för hand, med hänsyn till avtal, ledigheter och kompetens. Jag tror att det mesta av det arbetet följer regler som ett program kan följa. Då kan schemat komma tidigare, och schemaläggaren kan lägga sin tid på undantagen i stället för på grunden.",
    how: "Gränssnittet byggs i Next.js och en backend i Java. Scheman, avtal och ledigheter sparas i en databas, eftersom varje månad bygger på den förra. Själva fördelningen vill jag inte skriva från grunden. Det finns färdiga lösare för den här sortens problem, där man beskriver reglerna och låter lösaren leta efter det bästa schemat. Det svåra är att reglerna drar åt olika håll. Samma person ska helst ha samma pass, men luckor måste täckas, och vilan mellan passen får aldrig bli för kort. Därför börjar jag med att utforska Timefold, en lösare i Java som är gjord för personalscheman, och jämföra den med Googles OR-Tools. Sedan bygger jag det minsta som fungerar: ett väktarkontor och en månad, där heltidarnas pass redan ligger fast och resten antingen delas ut eller markeras som obemannade.",
  },
]);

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

export type IdeaSketch = {
  /** Shown under the sketch. */
  caption: string;
  /** What the sketch shows, for screen readers. */
  alt: string;
};

export type Idea = {
  slug: string;
  name: string;
  sentence: string;
  what: string;
  steps?: IdeaSteps;
  why: string;
  how: string;
  /**
   * A sketch of the idea's user interface, shown on the idea page. The sketch
   * itself is a component, listed by slug in src/components/ideas/sketches.tsx.
   */
  sketch?: IdeaSketch;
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
  {
    slug: "codepump",
    name: "CodePump",
    sentence:
      "Ett gym för att koda, där jag tränar två pass i veckan utan AI för att hålla mina kodmuskler i gång.",
    what: "CodePump är ett gym där jag tränar på att koda själv. Ett pass följer en fast ordning och har en timer. Jag värmer upp genom att läsa kod och säga vad den returnerar. Sedan gör jag några set med små uppgifter som jag skriver från en tom fil, tar mig an ett större problem och ser till sist hur passet gick. Uppgifterna kommer från Exercism och har färdiga tester, så det är alltid testerna som rättar, aldrig en AI. Jag tränar i JavaScript, TypeScript och Java. Kör jag fast kan jag ge upp och läsa en exempellösning i stället. Gymmet sparar varje pass och ger mig svårare uppgifter när de lätta går igenom, som att lägga på vikt.",
    steps: {
      caption: "Ordningen i ett pass",
      steps: [
        { name: "Uppvärmning", text: "läs kod och säg vad den returnerar" },
        { name: "Set", text: "små uppgifter från en tom fil" },
        { name: "Huvudlyft", text: "ett större problem att bryta ner" },
        { name: "Nedvarvning", text: "se hur passet gick" },
      ],
      exception: {
        name: "Ge upp",
        text: "exempellösningen visas, att läsa och jämföra med",
      },
    },
    why: "AI:n skriver mycket av koden åt mig nu, och jag märker att mina egna kodmuskler blir svagare. Ofta går jag in och läser kod och förstår inte vad som står. Ibland vill jag säga till AI:n vad den ska göra, men vet inte själv hur det ska göras. Då kan jag varken styra AI:n eller granska det den skriver. Man går till gymmet två gånger i veckan för att hålla kroppen stark, och jag vill ha ett ställe där jag tränar på att skriva kod, lösa problem och läsa kod på samma sätt, med AI:n utanför dörren.",
    how: "CodePump körs på min egen dator. Då behövs inget konto och ingen server som kör kod som någon annan har skrivit. Gränssnittet byggs i Next.js, med en kodeditor utan AI-förslag, och en backend kör Exercisms tester mot min lösning. Exercisms uppgifter, tester och exempellösningar ligger öppet under MIT-licens. Passen sparas i en liten SQLite-databas på datorn, eftersom varje pass bygger på det förra. Det svåra är att köra testerna pålitligt i tre språk, särskilt i Java, där min kod först måste kompileras och resultatet av JUnit-testerna läsas av. Jag börjar ändå med det minsta som fungerar: ett helt pass i JavaScript, från uppvärmning till nedvarvning, för att se om passet känns rätt att träna i. Sedan lägger jag till Java och TypeScript, träningsloggen och progressionen.",
    sketch: {
      caption:
        "Skiss av hur ett set kan se ut i CodePump. Editorn har inga AI-förslag, och testerna rättar.",
      alt: "Ett fönster med CodePump. Överst står pass 15, nivå 3, och timern visar 12:47. Under den visas passets fyra delar, där uppvärmningen är klar och set är aktivt. Uppgiften är set 2 av 3, skottår. Till vänster finns en editor med en funktion isLeapYear, till höger testerna: tre har gått igenom och ett har misslyckats, där 1900 gav true i stället för false. Under editorn finns knapparna Kör tester och Ge upp.",
    },
  },
]);

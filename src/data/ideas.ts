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
      "Ett skrivbordsprogram där jag skriver ett tal från skelett till färdig PDF, med citaten ur religiösa skrifter på samma ställe och helt utan AI.",
    what: "Podium leder mig från ett skelett till en färdig text. När jag startar ett projekt skriver jag ämnet, svarar på fem frågor om syftet och lägger till så många punkter jag vill. Varje punkt blir en rubrik i texten, och sedan skriver jag själv, på arabiska och svenska, blandat hur jag vill. Till höger finns ett bibliotek med de religiösa skrifter jag citerar, sorterat efter ämnen som tålamod eller välgörenhet. Citaten jag vill använda lägger jag i en korg till vänster och drar sedan in i texten, där de syns i vinrött med källan bredvid. Citerar jag något som inte finns i biblioteket kan jag markera det, och då står det att källan inte är kontrollerad. När jag vill exporterar jag en PDF som är färdig att läsa från.",
    steps: {
      caption: "Ordningen jag skriver ett tal i",
      steps: [
        { name: "Ämne", text: "vad talet handlar om" },
        { name: "Syfte", text: "vad publiken ska göra, känna och vara efteråt" },
        { name: "Punkter", text: "blir rubrikerna i texten" },
        { name: "Citat", text: "från biblioteket via korgen" },
        { name: "PDF", text: "klar att läsa från" },
      ],
      exception: {
        name: "Eget citat",
        text: "markeras som inte kontrollerat",
      },
    },
    why: "Jag håller tal ett par gånger i månaden, och de bygger på citat ur religiösa skrifter. I dag låter jag en AI fylla i skelettet. Men en AI kan hitta på citat eller blanda ihop källor, och jag vill skriva texten själv. Det som tar tid är att leta upp citaten och få dem exakt rätt, både ordagrant och med rätt källa. Jag vill ha skelettet, citaten och texten på ett ställe, och en PDF som ser likadan ut varje gång. Jag bygger Podium för mig själv, men andra som håller liknande tal ska kunna använda det.",
    how: "Podium blir ett skrivbordsprogram i Electron med TypeScript, och det fungerar helt utan internet. Biblioteket följer med i installationen, och nätverket är avstängt i programmet. AI används bara en gång, när jag bygger programmet, för att sortera citaten i ämnen. När programmet körs finns ingen AI. Textredigeraren är TipTap och biblioteket ligger i SQLite. Jag provade Qt och funderade på Java, men det svåra är att blanda arabiska, som skrivs från höger till vänster med vokaltecken över och under bokstäverna, med svenska i samma text och sedan få en exakt PDF. Det klarar Chromium redan. Sökningen är också svår, eftersom den ska hitta ett ord oavsett vokaltecken, och det gör SQLite inte av sig själv för arabiska. Det som fortfarande är öppet är licenserna. En del av texterna får följa med fritt, men för andra har jag inte hittat någon källa med tydlig licens än. Jag har byggt två prototyper som jag kastar efteråt. Nästa steg är det minsta som fungerar: skelett, textredigerare och PDF, med en enda bok i biblioteket.",
    sketch: {
      caption:
        "Skärmbild av prototypen i Electron. Till vänster skelettet och korgen, i mitten texten med citaten i vinrött, till höger biblioteket.",
      alt: "Ett fönster med tre paneler. Till vänster står skelettet för ett tal om generositet: ämnet, svaren på fem frågor om syftet och tre punkter. Under det ligger tre citat i korgen. I mitten ligger ett krämfärgat papper med rubriken Generositet. Under de två första punkterna står en kort text på svenska och citat på arabiska med svensk översättning, i vinrött, med källan i liten grå text bredvid. Ett citat som jag skrivit själv är markerat som ej verifierat. Till höger finns biblioteket med en sökruta och utfällda ämnen, med citat under varje ämne.",
    },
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

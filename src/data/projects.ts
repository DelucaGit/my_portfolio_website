/**
 * A picture or film of a project is named by its file name alone
 * ("hero-viewport.png"): the file sits in the project's folder in
 * public/projects/, and src/lib/project-files.ts is the one place that knows
 * which folder that is.
 */
export type ProjectImage = {
  /** A file name in the project's folder */
  src: string;
  alt: string;
};

export type ProjectVideo = {
  /** A file name in the project's folder */
  src: string;
  /** A file name in the project's folder */
  poster: string;
  /** Describes what the recording shows, for screen readers */
  alt: string;
  /**
   * false plays the film as a silent loop that cannot be paused, scrubbed or
   * clicked. Leave it out to show the browser's player controls.
   */
  controls?: false;
};

export type MediaSectionCopy = {
  eyebrow: string;
  heading: string;
  support: string;
};

export type ProjectMedia = {
  hero: ProjectImage;
  feature?: ProjectImage;
  /** Phone screenshots, shown in the shared mobile mockup strip */
  mobile: ProjectImage[];
  fullPage?: ProjectImage;
  fullPageCopy?: MediaSectionCopy;
  desktop?: ProjectImage;
  desktopCopy?: MediaSectionCopy;
  /** Extra screenshots stacked under a short heading */
  gallery?: ProjectImage[];
  galleryCopy?: MediaSectionCopy;
  /** Optional detail shown after the gallery (e.g. a small feature like branded email) */
  closing?: ProjectImage;
  closingCopy?: MediaSectionCopy;
  /** Optional screen recording of the site in use, shown in a browser frame */
  video?: ProjectVideo;
  videoCopy?: MediaSectionCopy;
};

/** A few big numbers about the build, each with a line that says what it counts. */
export type ProjectNumbers = {
  eyebrow: string;
  heading: string;
  items: {
    /** Rounded down, so it stays true as the project grows: "Över 800" */
    value: string;
    label: string;
  }[];
};

/** The parts of the system as boxes in a row, from the screen to the database. */
export type ProjectFlow = {
  eyebrow: string;
  heading: string;
  support?: string;
  steps: {
    name: string;
    /** One plain line about what the part does */
    text: string;
    /** What the part is built with, shown as a small label: "Java · Spring Boot" */
    builtWith: string;
  }[];
  /** A link under the boxes, for the reader who wants to see the code */
  link?: { name: string; href: string };
};

/** Who may do what: one column per role, one row per thing to do. */
export type ProjectRoles = {
  eyebrow: string;
  heading: string;
  support?: string;
  /** The column headings, in the order of every row's `cells` */
  roles: string[];
  rows: {
    action: string;
    /**
     * One per role: false when the role may not do it, otherwise a short word
     * for how far the right reaches ("Sina lag", "Alla lag", "Ja").
     */
    cells: (string | false)[];
  }[];
  /** A line under the table */
  note?: string;
};

export type Project = {
  slug: string;
  name: string;
  tagline: string;
  description: string;
  siteUrl: string;
  siteStatus?: "ended";
  githubUrl: string;
  buildLog?: { repository: string };
  tags: string[];
  year: number;
  stack: string[];

  image?: string;
  imageAlt?: string;

  walkthrough?: ProjectWalkthrough;

  detail: {
    overview: string[];
    challenge?: string[];
    solution?: string[];
    results?: string[];
    /** Shown right under the technologies */
    numbers?: ProjectNumbers;
    /** Shown after the numbers, before the challenge and the solution */
    flow?: ProjectFlow;
    /** Shown after the challenge and the solution */
    roles?: ProjectRoles;
    role?: string;
    client?: string;
    industry?: string;
    media?: ProjectMedia;
    seo: {
      title?: string;
      description: string;
    };
  };
};

/**
 * A recorded walkthrough of the live site, made with
 * `npm run record:walkthrough -- <slug>`, which visits the project's
 * `siteUrl`. The films live in public/walkthroughs/<slug>.webm, .mp4 and
 * .webp (the still image), see src/lib/project-files.ts.
 */
export type ProjectWalkthrough = {
  /** Length of the film in seconds */
  duration: number;
  /** What happens in the film: [the second it starts, what the visitor sees] */
  steps: [second: number, text: string][];
};

/**
 * Keeps every slug as its own literal type, so `ProjectSlug` below is the
 * exact list of slugs. A slug that is not in this file fails the build.
 */
function defineProjects<Slug extends string>(
  list: (Project & { slug: Slug })[],
) {
  return list;
}

export type ProjectSlug = (typeof projects)[number]["slug"];

export const projects = defineProjects([
  {
    slug: "uniclean-partners",
    name: "UniClean Partners",
    tagline: "En Next.js-hemsida för en städapp.",
    description:
      "UniClean har fått en app som fungerar som Uber fast för städning. Jag byggde den nya hemsidan i Next.js som vägleder kunder och städare dit.",
    siteUrl: "https://uniclean.nu",
    githubUrl: "https://github.com/DelucaGit/UniClean-Website",
    buildLog: { repository: "DelucaGit/UniClean-Website" },
    tags: ["Next.js", "Tailwind", "Lokalt"],
    year: 2026,
    stack: ["Next.js", "TypeScript", "Tailwind CSS", "Hostinger"],
    image: "studio-hero.webp",
    imageAlt:
      "UniCleans nya startsida i ett webbläsarfönster och i en telefon",
    detail: {
      overview: [
        "UniClean är ett städföretag med hemstäd, storstäd, flyttstäd och fönsterputs. Jag byggde deras förra hemsida i WordPress. När företaget fick en ny app behövde de en ny hemsida som vägleder dit. Jag var utvecklare för hemsidan. Appen är byggd av någon annan.",
      ],
      challenge: [
        "UniCleans förra hemsida var byggd för att ta emot offertförfrågningar.",
        "Sedan kom den nya appen. Den är som Uber fast för städning. Privatpersoner kopplas ihop med städare i området på nolltid. Samtidigt får professionella städare in kunder, precis som Uber låter vanliga förare köra åt andra.",
        "Då behövdes en ny hemsida som förklarar appen och vägleder både kunder och städare dit.",
      ],
      solution: [
        "Jag byggde en ny hemsida i Next.js som förklarar tjänsterna och visar vägen till appen.",
        "Jag lade ”Boka nu” i menyn så att knappen syns hela tiden, och gav varje avsnitt en tydlig väg vidare.",
        "Jag gav städare en egen väg in. De hittar partneransökan under ”Jobba hos oss”.",
        "Jag hämtade färgerna från appen, så steget från hemsida till app känns inte som ett byte av varumärke.",
        "Jag pekade om de gamla adresserna från WordPress-sajten, så sökträffar och sparade länkar fungerar som förut.",
      ],
      results: [
        "Hemsidan ligger live på uniclean.nu och har ersatt WordPress-sajten.",
        "Kunder och städare går från hemsidan direkt till appen.",
      ],
      role: "Utvecklare (hemsidan)",
      client: "UniClean",
      industry: "Lokal service",
      media: {
        hero: {
          src: "studio-hero.webp",
          alt: "Startsidan på dator och mobil, med knappar för att boka städning och bli partner",
        },
        video: {
          src: "walkthrough.mp4",
          poster: "walkthrough-poster.jpg",
          alt: "Inspelning där någon klickar sig igenom hemsidan: tjänster, de fyra stegen i Så funkar det och Jobba hos oss",
        },
        videoCopy: {
          eyebrow: "Film",
          heading: "Så känns det att använda hemsidan.",
          support:
            "Från startsidan till tjänsterna och de fyra stegen i ”Så funkar det”.",
        },
        mobile: [
          {
            src: "mobile-top.webp",
            alt: "Mobil startsida med rubriken Städning när du behöver den och knappar för att boka och bli partner",
          },
          {
            src: "mobile-tjanster.webp",
            alt: "Tjänsterna i mobilen: hemstäd, storstäd, flyttstäd och fönsterputs",
          },
          {
            src: "mobile-sa-funkar-det.webp",
            alt: "Så funkar det i mobilen, med en skärmbild från appen",
          },
          {
            src: "mobile-trygghet.webp",
            alt: "Avsnittet om att alla städare är verifierade med BankID",
          },
          {
            src: "mobile-partner.webp",
            alt: "Jobba som städare hos UniClean, med knapp för att ansöka som partner",
          },
        ],
        desktop: {
          src: "studio-wall.webp",
          alt: "Hemsidans avsnitt bredvid varandra, sedda snett uppifrån",
        },
        desktopCopy: {
          eyebrow: "Startsidan",
          heading: "Korta avsnitt som alla leder vidare.",
          support:
            "Jag byggde startsidan som en rad korta avsnitt: tjänster, så funkar det, trygghet, omdömen och jobba hos oss. Varje avsnitt har en egen knapp vidare.",
        },
        gallery: [
          {
            src: "studio-steps.webp",
            alt: "Så funkar det på dator och mobil, fyra steg från vald städning till betalning",
          },
          {
            src: "studio-phones.webp",
            alt: "Tre telefoner med tjänsterna, startsidan och Så funkar det",
          },
        ],
        galleryCopy: {
          eyebrow: "Fler bilder",
          heading: "Fyra steg som går att klicka på.",
          support:
            "Jag gjorde stegen i ”Så funkar det” klickbara. När du klickar på ett steg byter telefonen bild.",
        },
        closing: {
          src: "studio-partner.webp",
          alt: "Avsnittet Jobba som städare hos UniClean på dator och mobil",
        },
        closingCopy: {
          eyebrow: "Partner",
          heading: "En egen väg in för städare.",
          support:
            "Jag byggde ett eget avsnitt för den som vill jobba hos UniClean, med knapp till partneransökan.",
        },
      },
      seo: {
        title: "UniClean Partners. Ny hemsida i Next.js",
        description:
          "Case: UniClean Partners. Ny hemsida i Next.js som vägleder kunder och städare till UniCleans nya app.",
      },
    },
  },
  {
    slug: "job-look",
    name: "Job Look",
    tagline: "En egen app som hittar jobben och personerna bakom dem.",
    description:
      "Varje morgon letar Job Look upp nya utvecklarjobb, tar reda på vem som rekryterar och skriver ett första utkast till ett personligt meddelande. Jag byggde den för mitt eget jobbsökande.",
    siteUrl: "",
    githubUrl: "https://github.com/DelucaGit/job-hunt-assistant",
    buildLog: { repository: "DelucaGit/job-hunt-assistant" },
    tags: ["Next.js", "Claude Agent SDK", "Personligt projekt"],
    year: 2026,
    stack: [
      "Next.js",
      "TypeScript",
      "Node.js",
      "SQLite",
      "Claude Agent SDK",
      "Vitest",
      "Claude Code",
    ],
    image: "hero.webp",
    imageAlt:
      "Job Look med en lista över kontakter till vänster och ett färdigt mejlutkast till höger",
    detail: {
      overview: [
        "Job Look är en app jag byggde för mitt eget jobbsökande. Den körs lokalt på min dator. Varje morgon gör den en sökning, Daily Run, som hittar nya jobbannonser för utvecklare, tar reda på vem som rekryterar och skriver ett första utkast till ett meddelande till den personen.",
        "Appen är byggd som en lugn mejlklient för jobbsökandet: en lista till vänster, en person i taget till höger och meddelandet i mitten av allt.",
      ],
      challenge: [
        "Att söka jobb tar mycket tid. Annonserna ligger utspridda på Platsbanken och på företagens egna karriärsidor, och det står sällan vem man ska prata med.",
        "Ett personligt meddelande fungerar bättre än en ansökan i högen, men att skriva ett nytt till varje person från noll räcker inte tiden till.",
        "Samtidigt ville jag inte bygga något som loggar in på LinkedIn eller samlar data på fel sätt. Allt skulle komma från publika källor.",
      ],
      solution: [
        "Daily Run hämtar annonser från Platsbanken som matchar min målprofil: roller, nivå, Växjö först, sedan distans och resten av Sverige. En agent byggd med Claude Agent SDK läser dessutom karriärsidorna hos de företag jag vill jobba på.",
        "Agenten letar upp personen bakom varje annons och samlar några fakta om personen, var och en med en länk till källan. Den letar också efter en utvecklingschef eller tech lead hos intressanta företag som inte har någon annons ute just nu.",
        "Allt hamnar i flikar: Ad Contacts för personer bakom annonser, Cold Contacts för personer utan annons, Orphan Ads för annonser där ingen person hittades, Follow Up när någon inte har svarat på en vecka, och History.",
        "Utkasten skrivs utifrån min profil, annonsen och det agenten vet om personen. Jag kan be om en kortare eller mer formell version, byta till ett LinkedIn-meddelande eller ett annat språk. Nya utkast lär sig av hur jag har ändrat de meddelanden jag faktiskt skickat.",
        "Annonser som Daily Run inte hittar, till exempel hos konsultförmedlare, lägger jag till med en länk. Agenten läser sidan och fyller i formuläret, och jag kontrollerar varje fält innan något sparas.",
        "Kärnan i appen pratar bara med gränssnitt. Platsbanken, agenten, klockan och databasen är utbytbara delar, så testerna kör hela flöden mot fejkade versioner av dem. Datan ligger i SQLite via Nodes inbyggda node:sqlite.",
        "Varje del började som en issue på GitHub och byggdes i en egen pull request tillsammans med Claude Code.",
      ],
      results: [
        "Jag använder Job Look i mitt eget jobbsökande. Appen är ett aktivt projekt, och byggdagboken nedan visar varje del som har kommit till.",
        "Kärnan täcks av 63 automatiska tester som kör hela flöden, från Daily Run till skickat meddelande.",
        "Bilderna och filmen visar påhittade företag och personer. Appen körs bara lokalt och finns inte att prova på nätet.",
      ],
      industry: "Personligt verktyg",
      media: {
        hero: {
          src: "hero.webp",
          alt: "Ad Contacts med fyra kontakter och ett färdigt mejlutkast till en rekryterare",
        },
        video: {
          src: "walkthrough.mp4",
          poster: "walkthrough-poster.jpg",
          alt: "Inspelning där någon klickar runt i Job Look: väljer en kontakt, kortar utkastet, markerar det som skickat, går igenom flikarna och lägger till en annons från en länk",
          controls: false,
        },
        videoCopy: {
          eyebrow: "Film",
          heading: "En morgon i Job Look.",
          support:
            "Från dagens kontakter till ett skickat mejl, och en annons som läggs till med en länk.",
        },
        feature: {
          src: "follow-up.webp",
          alt: "Follow Up: tre kontakter som inte har svarat, med ett nytt utkast till uppföljning",
        },
        mobile: [],
        desktop: {
          src: "add-job-ad.webp",
          alt: "Add Job Ad: en länk har klistrats in och agenten har fyllt i titel, arbetsgivare, ort och datum",
        },
        desktopCopy: {
          eyebrow: "Lägg till en annons",
          heading: "Klistra in en länk, kontrollera fälten.",
          support:
            "Agenten läser annonsen och fyller i formuläret. Inget sparas förrän jag har gått igenom det.",
        },
        gallery: [
          {
            src: "draft-shorter.webp",
            alt: "Ett utkast till en rekryterare efter knappen Shorter, nu på fyra rader",
          },
          {
            src: "cold-contacts.webp",
            alt: "Cold Contacts: en IT-rekryterare på ett företag utan annons, med ett eget utkast",
          },
          {
            src: "orphan-ads.webp",
            alt: "Orphan Ads: tre annonser där ingen kontaktperson hittades ännu",
          },
          {
            src: "target-companies.webp",
            alt: "Target Companies: företagen där appen letar efter kontakter, med knappar för att ta bort och blockera",
          },
          {
            src: "target-profile.webp",
            alt: "Target Profile: roller, nivå, orter och om distansjobb räknas",
          },
          {
            src: "dark.webp",
            alt: "Samma vy som ovan i mörkt tema",
          },
        ],
        galleryCopy: {
          eyebrow: "Flikarna",
          heading: "En person i taget, och meddelandet i mitten.",
          support:
            "Färg betyder alltid något: en ny kontakt, en status eller ett fel. Resten är lugnt.",
        },
      },
      seo: {
        title: "Job Look. En app som hittar jobben och personerna bakom dem",
        description:
          "Case: en lokal Next.js-app som varje morgon hittar utvecklarjobb, personerna bakom dem och skriver ett första utkast till ett meddelande. Byggd med Claude Agent SDK.",
      },
    },
  },
  {
    slug: "fcvaxjo-app",
    name: "FC Växjö App",
    tagline: "En klubbapp där allt bakom skärmen är byggt i Java.",
    description:
      "Bakom FC Växjös app finns ett API som jag har byggt själv i Java och Spring Boot, med en PostgreSQL-databas. Tränarna lägger upp träningar och matcher i appen, och spelarna begär ledigt på samma ställe.",
    siteUrl: "",
    githubUrl: "https://github.com/DelucaGit/FC-Vaxjo-Mobile-App",
    buildLog: { repository: "DelucaGit/FC-Vaxjo-Mobile-App" },
    tags: ["Java", "React Native", "Förening"],
    year: 2026,
    stack: [
      "Java",
      "Spring Boot",
      "PostgreSQL",
      "React Native",
      "Expo",
      "TypeScript",
      "Docker",
      "GitHub Actions",
    ],
    image: "hero.webp",
    imageAlt:
      "Tre telefoner med FC Växjö-appen: närvarolistan för en träning, tränarens startsida och ledighetsbegäran som väntar på svar",
    detail: {
      overview: [
        "FC Växjö är fotbollsklubben jag redan byggt hemsidan åt. Nu bygger jag klubbens app. Allt bakom skärmen har jag byggt själv i Java: inloggningen, schemat och reglerna för vem som får se vad.",
        "Tränare, spelare, föräldrar och styrelse använder samma app, var och en med sin egen vy. Java-delen är byggd med Spring Boot och sparar allt i en PostgreSQL-databas. Appen i telefonen är byggd i React Native.",
      ],
      challenge: [
        "En klubb med flera lag behöver ett ställe där alla ser samma schema: när och var laget tränar, vad som har ändrats och vem som inte kommer.",
        "En hel termin med träningar ska kunna läggas upp snabbt, från telefonen, av en tränare som står vid planen.",
        "Spelarna är barn. Deras namn och uppgifter får aldrig hamna någonstans där de inte hör hemma.",
      ],
      solution: [
        "Jag byggde Java-delen själv. Den sköter inloggningen, håller reda på schemat och bestämmer vem som får se vad.",
        "Startsidan i appen visar nästa aktivitet och kommande vecka. Tränaren lägger till en fotbollsträning, fysträning eller match med en knapp.",
        "En ny träning läggs upp i sex korta steg: lag, dag, tid, plats och om den ska upprepas. Ska den upprepas varje vecka skapar Java-delen alla träningar fram till sista dagen.",
        "Spelaren eller en förälder begär ledigt från en träning eller match och väljer en orsak: sjuk, skola, familj, skada eller annat. Tränaren godkänner eller nekar.",
        "Reglerna följer klubbens roller. En tränare kan bara ändra sina egna lag, och en förälder ser bara sina egna barn. Tabellen längre ner visar vem som får göra vad.",
        "Inga uppgifter om spelarna visas utan inloggning. Ett automatiskt test går igenom allt som är öppet och kontrollerar att inget namn, mejl, telefonnummer eller tröjnummer följer med.",
        "Närvarolistan låses efter träningen, så att historiken stämmer även när laget ändras. Inloggningen spärras efter för många felaktiga försök.",
        "Varje del började som ett issue på GitHub och byggdes i en egen pull request. Viktiga beslut skrev jag ner, så att det går att se varför koden ser ut som den gör.",
      ],
      results: [
        "Appen fungerar i hela flödet, från en ny träningsserie till en godkänd ledighet. En pilot med klubben planeras i december 2026.",
        "Java-delen har över 800 automatiska tester. De körs av sig själva inför varje ändring, så ett fel upptäcks innan det når appen.",
        "Tidslinjen nedan visar varje pull request som har byggt appen.",
      ],
      numbers: {
        eyebrow: "I siffror",
        heading: "Så stort är bygget",
        items: [
          { value: "Över 20 000", label: "rader Java, testerna inräknade" },
          { value: "Över 800", label: "automatiska tester av Java-delen" },
          {
            value: "Över 100",
            label: "ändringar, var och en i en egen pull request",
          },
        ],
      },
      flow: {
        eyebrow: "Så hänger det ihop",
        heading: "Tre delar, och Java i mitten",
        support:
          "Appen frågar, Java-delen bestämmer och databasen kommer ihåg. Alla tre har jag byggt själv.",
        steps: [
          {
            name: "Appen i telefonen",
            text: "Det tränare, spelare och föräldrar ser och trycker på.",
            builtWith: "React Native",
          },
          {
            name: "Mitt Java-API",
            text: "Sköter inloggningen, håller reda på schemat och bestämmer vem som får se vad.",
            builtWith: "Java · Spring Boot",
          },
          {
            name: "Databasen",
            text: "Sparar lag, träningar, matcher, närvaro och ledighet.",
            builtWith: "PostgreSQL",
          },
        ],
        link: {
          name: "Se Java-koden på GitHub",
          href: "https://github.com/DelucaGit/FC-Vaxjo-Mobile-App/tree/master/API",
        },
      },
      roles: {
        eyebrow: "Roller",
        heading: "Vem får göra vad",
        support:
          "Klubben har fem roller, och var och en kommer bara åt sitt. Java-delen kontrollerar rollen varje gång någon vill se eller ändra något.",
        roles: ["Tränare", "Spelare", "Förälder", "Ordförande", "Admin"],
        rows: [
          {
            action: "Se schemat",
            cells: [
              "Sina lag",
              "Sitt lag",
              "Sina barns lag",
              "Alla lag",
              "Alla lag",
            ],
          },
          {
            action: "Lägga upp träningar och matcher, ta närvaro",
            cells: ["Sina lag", false, false, "Alla lag", "Alla lag"],
          },
          {
            action: "Begära ledigt",
            cells: [false, "För sig själv", "För sina barn", false, false],
          },
          {
            action: "Godkänna eller neka ledighet",
            cells: ["Sina lag", false, false, "Alla lag", "Alla lag"],
          },
          {
            action: "Lägga till spelare",
            cells: ["Sina lag", false, false, "Alla lag", "Alla lag"],
          },
          {
            action: "Lägga till lag och tränare",
            cells: [false, false, false, "Ja", "Ja"],
          },
          {
            action: "Utse ordförande och admin",
            cells: [false, false, false, false, "Ja"],
          },
        ],
        note: "Reglerna är skrivna i Java och har egna automatiska tester, roll för roll.",
      },
      role: "Design & utveckling",
      client: "FC Växjö",
      industry: "Fotbollsförening",
      media: {
        hero: {
          src: "hero.webp",
          alt: "Närvarolistan för en träning, tränarens startsida med nästa aktivitet och tre ledighetsbegäran som väntar på svar. Alla namn är påhittade.",
        },
        mobile: [
          {
            src: "coach-start.webp",
            alt: "Tränarens startsida: tre ledighetsbegäran väntar på svar, nästa träning i ett rött kort och kommande vecka",
          },
          {
            src: "new-training.webp",
            alt: "Ny träning, steg 1 av 6: vilket lag?",
          },
          {
            src: "training.webp",
            alt: "En träning: lag, plats, tränare och lagets tolv spelare, med knappen Närvaro",
          },
          {
            src: "attendance.webp",
            alt: "Närvaro: tio närvarande, en frånvarande och en ledig, med knappen Spara",
          },
          {
            src: "leave-requests.webp",
            alt: "Tränarens vy: tre ledighetsbegäran som väntar på svar, med knapparna Godkänn och Neka",
          },
          {
            src: "team.webp",
            alt: "Laget: tränarna och spelarna med tröjnummer och förälderns kontaktuppgifter",
          },
          {
            src: "menu.webp",
            alt: "Tränarens meny: aktiviteter, ledighetsbegäran, ny träning, ny match, lag, sök spelare och tidigare aktiviteter",
          },
          {
            src: "player-start.webp",
            alt: "Spelarens schema: nästa träning i ett rött kort och kommande vecka",
          },
          {
            src: "player-leave-request.webp",
            alt: "Spelarens vy: begär ledigt från en fysträning och välj orsak, till exempel sjuk, skola eller skada",
          },
          {
            src: "player-my-leave.webp",
            alt: "Spelarens ledighetsbegäran: en väntar på svar och kan dras tillbaka",
          },
        ],
      },
      seo: {
        title: "FC Växjö App. Klubbapp med API i Java och Spring Boot",
        description:
          "Case: en klubbapp för FC Växjö med ett eget API i Java och Spring Boot och en PostgreSQL-databas. Tränare lägger upp träningar och matcher, spelare begär ledigt. Appen är byggd i React Native.",
      },
    },
  },
  {
    slug: "sabaah-al-wuruud",
    name: "Sabaah Al-Wuruud",
    tagline: "En adhkar-app för Android som jag byggde till min fru.",
    description:
      "Min frus favoritapp för adhkar hade fyllts med reklam. Jag byggde en egen till henne i hennes favoritfärger, med bara det hon använder, och levererade den som en signerad APK.",
    siteUrl: "",
    githubUrl: "https://github.com/DelucaGit/sabaah-al-wuruud",
    buildLog: { repository: "DelucaGit/sabaah-al-wuruud" },
    tags: ["Android", "Capacitor", "Personligt projekt"],
    year: 2026,
    stack: [
      "JavaScript",
      "Vite",
      "Capacitor",
      "Android Studio",
      "Vitest",
      "Claude Code",
    ],
    image: "hero.png",
    imageAlt:
      "Tre telefoner med adhkar-appen Sabaah Al-Wuruud i lavendel, i ljust och mörkt läge",
    detail: {
      overview: [
        "Min fru och jag har varit gifta i fem år. Sabaah Al-Wuruud är en Android-app jag byggde till henne. Namnet är arabiska och betyder ”rosornas morgon” (Morning of Roses). I appen finns morgon- och kvällsadhkar, bönetider och hennes Koran-memorering på ett ställe. Adhkar är korta böner och åminnelser som vi muslimer läser varje morgon och kväll. Med dem ber vi vår Skapare att skydda oss under dagen och natten.",
        "Appen är gjord för en enda användare. Den har hennes favoritfärger, bara de delar hon faktiskt använder och ingenting annat.",
      ],
      challenge: [
        "Hennes favoritapp för adhkar, Daily Supplications, hade med tiden fyllts med reklam och en massa funktioner hon aldrig använder. Det som skulle vara en lugn stund på morgonen började med att klicka bort annonser.",
        "Hon behövde inte fler funktioner. Hon behövde färre: sina adhkar, dagens bönetider och ett enkelt sätt att följa sin memorering.",
        "Appen skulle fungera utan internet och utan konto, och jag ville kunna ge den till henne direkt utan att gå via Google Play.",
      ],
      solution: [
        "Fyra flikar och inget mer: Today, Adhkar, Qur'an och Me. Dagen visas som en tidslinje där morgon-, kvälls- och sovadhkar ligger mellan bönetiderna.",
        "Lavendel som grundfärg, ljust och mörkt läge och justerbar arabisk textstorlek. Hälsningen på startsidan är personlig.",
        "När hon markerar en sida som memorerad visar startsidan en vers från sidorna hon kan, tillsammans med Tafsir al-Muyassar.",
        "Allt ligger i appen: hela Koranen (604 sidor, 6 236 verser), tafsir, typsnitt och bönetider som räknas ut lokalt med biblioteket adhan. Appen gör inga nätverksanrop och samlar ingen data.",
        "Byggd med vanlig JavaScript i ES-moduler och Vite, utan ramverk. Capacitor packar webbappen som en riktig Android-app med lokala notiser och haptik.",
        "Arbetet planerades i GitHub Issues innan något byggdes: mål, epics, user stories och tasks. Varje issue blev en liten pull request, runt 60 stycken, skrivna tillsammans med Claude Code.",
        "Android-projektet byggs med Gradle och Android Studios SDK. Först en debug-APK för att testa på hennes telefon, sedan en release-APK signerad med en egen nyckel som bara finns lokalt och aldrig i repot.",
      ],
      results: [
        "Version 1.0 är byggd, signerad och verifierad med apksigner. APK-filen är 6,4 MB och innehåller allt, inklusive hela Koranen.",
        "Hon fick appen som en fil i WhatsApp tillsammans med en kort installationsguide i PDF. Ingen butik, inget konto och ingen reklam.",
        "Logiken för bönetider, påminnelser, memorering och sparad data täcks av 236 automatiska tester.",
        "Nästa steg är redan inskrivna som issues: en rättning av ett arabiskt tecken i version 1.0.1 och en mushaf-läsare sida för sida i en senare version.",
      ],
      industry: "Personlig Android-app",
      media: {
        hero: {
          src: "hero.png",
          alt: "Dagens adhkar, nästa bön och dagens reflektion, i ljust och mörkt läge",
        },
        mobile: [
          {
            src: "today.png",
            alt: "Today: nästa bön, dagens bönetider och dagens reflektion med vers och tafsir",
          },
          {
            src: "adhkar.png",
            alt: "Adhkar: dagen som tidslinje med morgon-, kvälls- och sovadhkar mellan bönerna",
          },
          {
            src: "morning.png",
            alt: "Läsaren för morgonadhkar, en dhikr i taget med räknare",
          },
          {
            src: "quran.png",
            alt: "Qur'an: memorering sida för sida, här med första sidan markerad",
          },
          {
            src: "istikhara.png",
            alt: "Istikhara-bönen med markerade ord där man nämner sitt ärende",
          },
          {
            src: "settings.png",
            alt: "Me: namn, färg, utseende, arabisk textstorlek och påminnelser",
          },
          {
            src: "today-dark.png",
            alt: "Today i mörkt läge",
          },
        ],
        closing: {
          src: "review.jpg",
          alt: "Chatt där min fru svarar på skärmbilderna av appen: Du skojar, jag älskar den",
        },
        closingCopy: {
          eyebrow: "Recension",
          heading: "Den enda recensionen som räknas.",
          support:
            "Appen har en enda användare. Så här svarade hon när jag skickade de första skärmbilderna. Något bättre betyg kan den inte få.",
        },
      },
      seo: {
        title: "Sabaah Al-Wuruud. Adhkar-app för Android",
        description:
          "Case: en minimalistisk adhkar-app för Android byggd till min fru. JavaScript, Vite och Capacitor, helt offline och levererad som signerad APK.",
      },
    },
  },
  {
    slug: "zenith-kampsport",
    name: "Zenith Kampsport",
    tagline: "Underhåll av en Next.js-hemsida för en kampsportsklubb.",
    description:
      "Jag tog över Zenith Kampsports hemsida när den tidigare utvecklaren inte kunde fortsätta. Jobbar med schema, layout och publicering via GitHub och Vercel.",
    siteUrl: "https://www.zenithkampsport.se",
    githubUrl: "https://github.com/esam95/usc-nextjs",
    tags: ["Next.js", "Underhåll", "Förening"],
    year: 2026,
    stack: ["Next.js", "TypeScript", "Tailwind", "Vercel"],
    image: "hero-viewport.png",
    imageAlt: "Zenith Kampsport startsida med hero och knappar för medlemskap",
    detail: {
      overview: [
        "Zenith Kampsport är en kampsportsklubb i Järva. Hemsidan fanns redan i Next.js, med schema, medlemskap och kontakt.",
        "Jag är deras nya utvecklare. Jag underhåller koden, förbättrar det som behövs och publicerar via GitHub till Vercel.",
      ],
      challenge: [
        "Den tidigare utvecklaren kunde inte fortsätta. Klubben behövde någon som kan Next.js och kan ta hand om hemsidan över tid.",
        "Schemat är det medlemmarna använder mest. Det måste vara lätt att läsa, även på mindre laptopskärmar där layouten tidigare blev trång.",
      ],
      solution: [
        "Jag tog över repot och deployen (GitHub till Vercel) så ändringar går live utan manuell uppladdning.",
        "Jag har arbetat med schemasidan så träningstiderna är tydligare.",
        "Jag har anpassat layouten så hemsidan funkar bättre på mindre laptopskärmar, inte bara på stora skärmar och mobil.",
      ],
      results: [
        "Hemsidan ligger live på zenithkampsport.se.",
        "Klubben har en utvecklare som kan fortsätta förbättra sidan när behov uppstår.",
        "Schema och layout på mindre skärmar är mer användbara för medlemmar och nyfikna som vill provträna.",
      ],
      role: "Underhåll och vidareutveckling",
      client: "Zenith Kampsport",
      industry: "Kampsportsklubb",
      media: {
        hero: {
          src: "hero-viewport.png",
          alt: "Startsida med hero, logotyp och knappar för medlemskap och klasser",
        },
        mobile: [],
        desktop: {
          src: "schema-viewport.png",
          alt: "Veckoschema med färgade pass för boxning, BJJ och brottning",
        },
        desktopCopy: {
          eyebrow: "Schema",
          heading: "Träningstiderna syns direkt.",
          support:
            "Medlemmar och besökare ska snabbt se när passen går och var lokalen ligger.",
        },
        gallery: [
          {
            src: "schema-laptop.png",
            alt: "Samma schema på en mindre laptopbredd, 1280 pixlar",
          },
          {
            src: "om-oss-viewport.png",
            alt: "Om oss-sidan med hero och klubbens berättelse",
          },
        ],
        galleryCopy: {
          eyebrow: "Layout",
          heading: "Bättre på mindre laptopskärmar.",
          support:
            "Många surfar på 13–14 tum. Sidan ska kännas lugn där också, inte bara på stor skärm.",
        },
        closing: {
          src: "medlemskap-viewport.png",
          alt: "Medlemskapssidan med priser och knappar för att bli medlem",
        },
        closingCopy: {
          eyebrow: "Medlemskap",
          heading: "Priser och nästa steg på samma ställe.",
          support:
            "Besökare som vill börja ska hitta medlemsnivåer utan att leta runt på hemsidan.",
        },
      },
      seo: {
        title: "Zenith Kampsport. Underhåll i Next.js",
        description:
          "Case: Zenith Kampsport. Underhåll av en Next.js-klubbhemsida med fokus på schema och layout, publicerad via GitHub och Vercel.",
      },
    },
  },
  {
    slug: "fcvaxjo-reborn",
    name: "FC Växjö Reborn",
    tagline: "En ny Next.js-hemsida för en fotbollsförening.",
    description:
      "Ombyggd hemsida för FC Växjö med Next.js, GitHub och Hostinger CI. Förberedd för schemauppdateringar från mobil.",
    siteUrl: "https://fcvaxjo.se",
    githubUrl: "https://github.com/DelucaGit/FC-Vaxjo-Website",
    buildLog: { repository: "DelucaGit/FC-Vaxjo-Website" },
    tags: ["Next.js", "Förening", "CI/CD"],
    year: 2026,
    stack: ["Next.js", "GitHub", "Hostinger"],
    image: "news-viewport.png",
    imageAlt:
      "FC Växjö Reborn: nyheter och träningstider i Next.js-layout",
    walkthrough: {
      duration: 17.8,
      steps: [
        [0, "Öppnar startsidan"],
        [1.4, "Skrollar till kommande matcher"],
        [4, "Öppnar Matcher i menyn"],
        [6.9, "Växlar till spelade matcher och resultat"],
        [9.4, "Skrollar bland resultaten"],
        [11.4, "Öppnar Träningstider"],
        [14.3, "Går tillbaka till startsidan"],
      ],
    },
    detail: {
      overview: [
        "Klubben behövde en hemsida som funkar 2026. Föräldrar ska hitta träningstider och nyheter utan att leta.",
        "Jag byggde den i Next.js, lade upp den via GitHub till Hostinger, och planerar en app som kan skicka schema senare.",
      ],
      challenge: [
        "Den gamla hemsidan räckte inte. Info om träning och medlemskap var svår att hitta.",
        "De ville också kunna uppdatera schema från mobilen längre fram. Då måste hemsidan kunna ta emot data, inte bara visa text.",
      ],
      solution: [
        "Jag byggde om hemsidan i Next.js: startsida, nyheter, träningstider, historia, sponsring och kontakt.",
        "Jag flyttade hemsidan och mejlen från One.com till Hostinger och behöll klubbens gamla mejlkonton.",
        "Sponsorformuläret skickar ett eget HTML-mejl med klubbens färger, inte ett tråkigt systemmejl.",
        "Koden ligger på GitHub och publiceras till Hostinger med CI.",
      ],
      results: [
        "Hemsidan ligger live på fcvaxjo.se.",
        "Flytten sparade klubben ungefär 2 500 kr per år.",
        "De får egna mejl från formuläret, i klubbens svart-guld-stil.",
        "Nästa steg är schema från app.",
      ],
      role: "Design & utveckling",
      client: "FC Växjö",
      industry: "Fotbollsförening",
      media: {
        hero: {
          src: "hero-viewport.png",
          alt: "Startsida med hero, statistik och knappar för träningstider",
        },
        mobile: [],
        desktop: {
          src: "news-viewport.png",
          alt: "Nyhetskort och träningstider på samma sida",
        },
        desktopCopy: {
          eyebrow: "Innehåll",
          heading: "Nyheter och tider synliga direkt.",
          support:
            "Föräldrar och spelare ska snabbt hitta senaste nytt och när lagen tränar.",
        },
        gallery: [
          {
            src: "training-viewport.png",
            alt: "Träningsschema i kortlayout, förberett för uppdateringar från mobil",
          },
        ],
        galleryCopy: {
          eyebrow: "Nästa steg",
          heading: "Redo för schema från mobilen.",
          support:
            "Hemsidan kan senare ta emot träningstider från en app och API, utan att byggas om från grunden.",
        },
        closing: {
          src: "email-layout.png",
          alt: "Eget HTML-mejl till klubben med FC Växjö-header och sponsorförfrågan",
        },
        closingCopy: {
          eyebrow: "Mejl",
          heading: "Egna mejl till klubben.",
          support:
            "När någon skickar en sponsorförfrågan får klubben ett eget mejl, inte ett vanligt systemmejl.",
        },
      },
      seo: {
        title: "FC Växjö Reborn. Next.js",
        description:
          "Case: FC Växjö Reborn. Ny klubbhemsida i Next.js med GitHub CI till Hostinger, förberedd för schema från mobilapp.",
      },
    },
  },
  // The Andalus Calendar is hidden for now (#147): not on the start page, not
  // in the archive and without a case page. Its pictures, previews and films
  // are still in public/. Remove the comment marks to show it again.
  // {
  //   slug: "andalus-calendar",
  //   name: "The Andalus Calendar",
  //   tagline: "En kalenderapp med bönetider, byggd i React och Firebase.",
  //   description:
  //     "Personlig kalenderapp med gregoriansk och hijri-kalender, bönetider i UI:t och uppgifter i samma vy. Live beta.",
  //   siteUrl: "https://andaluscalendar.com/",
  //   githubUrl: "",
  //   buildLog: { repository: "DelucaGit/the-andalus-calendar" },
  //   tags: ["React", "Firebase", "Kalender"],
  //   year: 2026,
  //   stack: ["React", "Firebase", "Hostinger"],
  //   image: "hero-viewport.png",
  //   imageAlt:
  //     "The Andalus Calendar i månadsvy, bönetider till vänster, hijri-datum i rutnätet och uppgifter till höger",
  //   walkthrough: {
  //     duration: 19.7,
  //     steps: [
  //       [0, "Öppnar startsidan"],
  //       [2.5, "Läser om dubbla kalendrar"],
  //       [5.3, "Tittar på bönetiderna i vyn"],
  //       [8.1, "Tittar på uppgiftslistan"],
  //       [11, "Läser om integritet"],
  //       [13.8, "Stannar vid knappen Get Started Now"],
  //       [16.8, "Skrollar tillbaka till toppen"],
  //     ],
  //   },
  //   detail: {
  //     overview: [
  //       "Syftet var enkelt: sluta hoppa mellan appar. I stället för att kolla bönetiden någon annanstans skulle den synas där jag redan planerar dagen.",
  //     ],
  //     challenge: [
  //       "Vardagen bodde i en kalender. Salah bodde i en annan app. Utan en gemensam vy var det lätt att planera något som krockade med bönetiden, bara för att de två inte pratade med varandra.",
  //     ],
  //     solution: [
  //       "Jag byggde The Andalus Calendar i React och Firebase: en kalender där bönetider ligger rakt i planeringsvyn, med växling mellan gregoriansk och hijri-kalender och uppgifter i samma yta. Jag använde Google AI Studio under bygget och hostade på Hostinger, med automatisk uppdatering när huvudkoden ändras.",
  //     ],
  //     results: [
  //       "En live beta på andaluscalendar.com (version 2026.1). Jag pausade i början av 2026 när jag fick mitt första barn, och hoppas återvända, men appen går att använda redan nu.",
  //     ],
  //     role: "Produkt, design & utveckling",
  //     client: "Eget projekt",
  //     industry: "Kalender / produktivitet",
  //     media: {
  //       hero: {
  //         src: "hero-viewport.png",
  //         alt: "Månadsvy med nedräkning till Maghrib, hijri-datum och uppgifter i sidopanelen",
  //       },
  //       feature: {
  //         src: "day-overlay.png",
  //         alt: "Dagsvy där Dhuhr, Asr, Maghrib och Isha ritas som linjer i tidsschemat",
  //       },
  //       mobile: [],
  //       desktop: {
  //         src: "settings.png",
  //         alt: "Inställningar för ljust/mörkt läge, gregoriansk eller hijri-kalender och böneräkningsmetod",
  //       },
  //       desktopCopy: {
  //         eyebrow: "Inställningar",
  //         heading: "Hijri, mörkt läge och böneräkning, i samma meny.",
  //         support:
  //           "Växla kalendertyp, välj böneräkningsmetod och utseende utan att lämna dagen.",
  //       },
  //       gallery: [
  //         {
  //           src: "landing-hero.png",
  //           alt: "Andalus landningssida. Version 2026.1 now live",
  //         },
  //         {
  //           src: "landing-dual-calendar.png",
  //           alt: "Landningssida, dual-calendar med hijri, helgdagar och sol/måne-spårning",
  //         },
  //         {
  //           src: "landing-prayer.png",
  //           alt: "Landningssida, bönetider som överlägg i dagsvyn",
  //         },
  //         {
  //           src: "landing-tasks.png",
  //           alt: "Landningssida, uppgifter för vardag och andliga vanor i samma yta",
  //         },
  //         {
  //           src: "landing-privacy.png",
  //           alt: "Landningssida, integritet: säker molnlagring och ingen dataförsäljning",
  //         },
  //       ],
  //       galleryCopy: {
  //         eyebrow: "Landningen",
  //         heading: "Så möter besökaren appen innan de loggar in.",
  //         support:
  //           "Hijri-kalender, bönetider och uppgifter, förklarat redan på startsidan.",
  //       },
  //     },
  //     seo: {
  //       title: "The Andalus Calendar. React & Firebase",
  //       description:
  //         "Case: The Andalus Calendar, en React- och Firebase-kalender där muslimska bönetider sitter i samma UI som dagen.",
  //     },
  //   },
  // },
  {
    slug: "takkoll",
    name: "TakKoll",
    tagline: "En WordPress-hemsida för ett takföretag.",
    description:
      "Hemsida för TakKoll: takmålning, omläggning, tvätt, isolering och service, med bokning och ROT synligt från start.",
    siteUrl: "https://takkoll.se",
    githubUrl: "",
    tags: ["WordPress", "Lokalt", "Leadgen"],
    year: 2025,
    stack: ["WordPress", "Elementor"],
    image: "hero-viewport.jpg",
    imageAlt: "TakKoll startsida, professionella taklösningar",
    detail: {
      overview: [
        "Ett tak är husets viktigaste skydd. Ändå är det ofta det man skjuter på att ta hand om. TakKoll ville ändra på det.",
        "De erbjuder allt från taktvätt och målning till omläggning, isolering och serviceavtal. Men deras tidigare sida gjorde det svårt för husägare att förstå vad de faktiskt fick hjälp med, och varför det var smart att agera i tid.",
      ],
      challenge: [
        "Husägare förstod inte erbjudandet. Tjänsterna fanns, men sidan förklarade varken vad som ingick eller varför det lönade sig att boka en besiktning innan skadan blev dyr.",
      ],
      solution: [
        "Vi tog fram en ny lösning: kostnadsfri onlinebokning av takbesiktning där kunden själv väljer datum. Tjänsterna paketerades tydligt, vad de innebär och varför de behövs. ROT-avdraget syns från start, så besökaren ser hur mycket som går att spara. FAQ och guider svarar på vanliga frågor och bygger förtroende.",
      ],
      results: [
        "Nu möts besökaren av en hemsida som förklarar, förenklar och gör det lätt att boka. TakKoll får in fler förfrågningar, och husägare får bättre skydd för sina hem.",
      ],
      role: "Design & WordPress-bygge",
      client: "TakKoll",
      industry: "Tak & fastighetsservice",
      media: {
        hero: {
          src: "hero-viewport.jpg",
          alt: "TakKoll-hero med takarbetare och tydlig CTA",
        },
        feature: {
          src: "services-viewport.jpg",
          alt: "TakKolls tjänstekort, målning, omläggning, service och isolering",
        },
        mobile: [
          {
            src: "mobile-1.png",
            alt: "TakKoll mobil hero med ROT-avdrag på takrenovering",
          },
          {
            src: "mobile-2.png",
            alt: "TakKoll mobil tjänstekort, takmålning och takomläggning",
          },
          {
            src: "mobile-3.png",
            alt: "TakKoll mobil, därför väljer husägare TakKoll, med kostnadsfri offert",
          },
        ],
        fullPage: {
          src: "page-home.png",
          alt: "Hela TakKoll-startsida från topp till botten",
        },
        fullPageCopy: {
          eyebrow: "Hela sidan",
          heading: "Scrolla igenom hela berättelsen.",
          support:
            "Från hero och ROT till tjänster, FAQ och bokning, dra eller scrolla inne i ramen.",
        },
        desktop: {
          src: "safety-viewport.png",
          alt: "TakKoll taksäkerhet, utrustning enligt Boverkets regler",
        },
        desktopCopy: {
          eyebrow: "Trygghet",
          heading: "Taksäkerhet enligt boken, inte löst prat.",
          support:
            "Snörasskydd, gångbryggor och livlinefästen, installerat och dokumenterat enligt Boverkets regler.",
        },
      },
      seo: {
        title: "TakKoll. WordPress",
        description:
          "Case: TakKoll, hur en tydligare WordPress-hemsida gjorde takbesiktning enkelt att boka och ROT synligt från start.",
      },
    },
  },
  {
    slug: "bilservicekoll",
    name: "BilserviceKoll",
    tagline: "En WordPress-hemsida för en bilverkstad i Gävle.",
    description:
      "Hemsida för BilserviceKoll: service, oljebyten, däck och besiktningskontroll, med onlinebokning och bilupphämtning.",
    siteUrl: "https://bilservicekoll.se",
    githubUrl: "",
    tags: ["WordPress", "Lokalt", "Leadgen"],
    year: 2025,
    stack: ["WordPress", "Elementor"],
    image: "hero-viewport.png",
    imageAlt: "BilserviceKoll startsida, hero med bilservice och biluppämtning",
    detail: {
      overview: [
        "Bilar måste servas. Men för många känns det krångligt.",
        "BilserviceKoll ville ändra på det. De erbjuder service, oljebyten, däck och besiktningskontroll, till och med upphämtning av bilen hemma eller på jobbet.",
      ],
      challenge: [
        "Hemsidan visade inte fördelarna. Tjänsterna var svåra att överblicka. Och bokningen saknade enkelhet.",
      ],
      solution: [
        "Vi byggde en ny hemsida: ett smidigt bokningssystem online där kunden bokar tid och får offert bekräftad innan arbetet startar. Tjänsterna presenterades tydligt i enkla block. Verkstadens garanti på godkänd besiktning lyftes fram. Formulär och kontaktvägar gjorde det enkelt att boka, fråga och få svar.",
      ],
      results: [
        "Fler bokningar via hemsidan, färre frågetecken hos kunderna, och en digital närvaro som speglar verkstadens löfte: trygghet, transparens och service på riktigt.",
      ],
      role: "Design & WordPress-bygge",
      client: "BilserviceKoll",
      industry: "Bilverkstad",
      media: {
        hero: {
          src: "hero-viewport.png",
          alt: "BilserviceKoll startsida, hero med bilservice och biluppämtning",
        },
        feature: {
          src: "services-viewport.png",
          alt: "BilserviceKoll tjänster, bilservice, oljebyte, besiktning, däckbyte och däckhotell",
        },
        mobile: [],
        fullPage: {
          src: "page-home.webp",
          alt: "Hela BilserviceKoll-startsida från topp till botten",
        },
        fullPageCopy: {
          eyebrow: "Hela sidan",
          heading: "Scrolla igenom hela berättelsen.",
          support:
            "Dra eller scrolla inne i ramen för att se sidan från topp till botten.",
        },
        desktop: {
          src: "booking-calendar.webp",
          alt: "Bokningskalender, välj tjänst, datum och tid direkt på hemsidan",
        },
        desktopCopy: {
          eyebrow: "Bokning",
          heading: "Ingen telefon behövs, tiden bokas direkt.",
          support:
            "Kunden väljer tjänst, datum och tid i en kalender som visar lediga tider live.",
        },
      },
      seo: {
        title: "BilserviceKoll. WordPress",
        description:
          "Case: BilserviceKoll, hur en tydligare WordPress-hemsida gjorde bilservice i Gävle enkelt att boka.",
      },
    },
  },
  {
    slug: "stadkoll",
    name: "Städkoll",
    tagline: "Frontend och UX/UI-design för en flyttstädfirma.",
    description:
      "Hemsida för Städkoll: professionell flyttstädning till fast pris, med 14 dagars garanti och RUT-avdrag.",
    siteUrl: "https://stadkoll.se",
    githubUrl: "",
    tags: ["Frontend", "UX/UI", "Leadgen"],
    year: 2025,
    stack: ["Frontend", "UX & UI-design"],
    image: "hero-viewport.webp",
    imageAlt: "Städkoll startsida, hero med flyttstädning till fast pris",
    detail: {
      overview: [
        "Att flytta är jobbigt nog. Och för många blir flyttstädningen droppen.",
        "Städkoll ville göra det enkelt. De erbjuder professionell flyttstädning till fast pris, med 14 dagars garanti och direkt RUT-avdrag.",
      ],
      challenge: [
        "Hemsidan de hade berättade inte det på ett tydligt sätt. Kunderna fick inte den trygghet och enkelhet som faktiskt fanns i tjänsten.",
      ],
      solution: [
        "Vi byggde en ny hemsida: en tydlig offertfunktion som ger kunden ett fast pris direkt. En enkel struktur som lyfter vad som ingår i flyttstädningen. Garantin och RUT-avdraget synligt från start, så att kunden känner sig trygg. Snabb kontaktväg via formulär och call-to-action på varje sida.",
      ],
      results: [
        "Fler förfrågningar, en smidigare process för kunderna och en hemsida som speglar Städkolls löfte, trygg, enkel och prisvärd flyttstädning.",
      ],
      role: "Frontend, UX & UI-design",
      client: "Städkoll",
      industry: "Flyttstädning",
      media: {
        hero: {
          src: "hero-viewport.webp",
          alt: "Städkoll startsida, hero med flyttstädning till fast pris",
        },
        mobile: [],
        fullPage: {
          src: "page-home.webp",
          alt: "Hela Städkoll-startsida från topp till botten",
        },
        fullPageCopy: {
          eyebrow: "Hela sidan",
          heading: "Scrolla igenom hela berättelsen.",
          support:
            "Dra eller scrolla inne i ramen för att se sidan från topp till botten.",
        },
      },
      seo: {
        title: "Städkoll. Frontend & UX/UI",
        description:
          "Case: Städkoll, hur en tydligare hemsida gjorde flyttstädning till fast pris enkelt att boka.",
      },
    },
  },
  {
    slug: "brandsakerhetskoll",
    name: "Brand & Säkerhetskoll",
    tagline: "Frontend och UX/UI-design för en brandskyddsfirma i Gävle.",
    description:
      "Hemsida för Brand & Säkerhetskoll: brandsläckare, brandvarnare och brandfiltar, med tydliga produkter och offert direkt på sidan.",
    siteUrl: "https://brandsakerhetskoll.se",
    githubUrl: "",
    tags: ["Frontend", "UX/UI", "Leadgen"],
    year: 2025,
    stack: ["Frontend", "UX & UI-design"],
    image: "hero-viewport.webp",
    imageAlt: "Brand & Säkerhetskoll startsida, hero med brandsläckare och trygghet i hemmet",
    detail: {
      overview: [
        "Trygghet börjar i hemmet. Men utan rätt brandskydd är den skör.",
        "Brand & Säkerhetskoll erbjuder brandsläckare, brandvarnare och brandfiltar. CE-märkta, certifierade och framtagna för att rädda liv. Men deras hemsida berättade inte det på rätt sätt.",
      ],
      challenge: [
        "Produkter låg gömda. Budskapet var splittrat. Kunderna fick inte förtroendet som krävs när man pratar säkerhet.",
      ],
      solution: [
        "Vi byggde en ny hemsida: tydliga produktbeskrivningar med fokus på användning och trygghet. Offertförfrågan direkt på sidan för enkel konvertering. Säkerhetsinformation som stärker deras expertroll.",
      ],
      results: [
        "En sida som inte bara säljer produkter, utan också förmedlar förtroende, trygghet och kunskap.",
      ],
      role: "Frontend, UX & UI-design",
      client: "Brand & Säkerhetskoll",
      industry: "Brandskydd",
      media: {
        hero: {
          src: "hero-viewport.webp",
          alt: "Brand & Säkerhetskoll startsida, hero med brandsläckare och trygghet i hemmet",
        },
        mobile: [],
        fullPage: {
          src: "page-home.webp",
          alt: "Hela Brand & Säkerhetskoll-startsida från topp till botten",
        },
        fullPageCopy: {
          eyebrow: "Hela sidan",
          heading: "Scrolla igenom hela berättelsen.",
          support:
            "Dra eller scrolla inne i ramen för att se sidan från topp till botten.",
        },
      },
      seo: {
        title: "Brand & Säkerhetskoll. Frontend & UX/UI",
        description:
          "Case: Brand & Säkerhetskoll, hur en tydligare hemsida byggde förtroende kring brandskydd i Gävle.",
      },
    },
  },
  {
    slug: "scooterkoll",
    name: "Scooterkoll",
    tagline: "SEO, frontend och UX/UI-design för en scooterverkstad i Gävle.",
    description:
      "Hemsida för Scooterkoll i Gävle: reparation av alla märken, med tydlig bokning, FAQ och offert nära till hands.",
    siteUrl: "https://scooterkoll.se",
    githubUrl: "",
    tags: ["Frontend", "UX/UI", "SEO"],
    year: 2025,
    stack: ["SEO", "Frontend", "UX & UI-design"],
    image: "hero-viewport.webp",
    imageAlt: "Scooterkoll startsida, hero med offertformulär och 365+ reparerade scootrar",
    detail: {
      overview: [
        "Elscootrar är smidiga. Tills de går sönder.",
        "Scooterkoll i Gävle reparerar alla märken, snabbt och lokalt. Men deras gamla hemsida visade inte styrkan i erbjudandet. Kunderna fick inte svar på enkla frågor. Och det var otydligt hur man faktiskt bokar.",
      ],
      challenge: [
        "Erbjudandet syntes inte. Vanliga frågor saknade svar. Och bokningen var svår att hitta, vilket kostade både kunder och tid i support.",
      ],
      solution: [
        "Vi byggde en ny hemsida som löste fyra saker: tydlig struktur med klara steg för hur man bokar, vanliga frågor och svar som sparar tid för både kund och support, en offert-knapp nära till hands som driver fler förfrågningar, och formulär i livechatt-format som gör kontakt snabbt och enkelt direkt på sidan.",
      ],
      results: [
        "Fler förfrågningar från lokala kunder. Mindre supportärenden kring enkla frågor. Och en hemsida som speglar deras service, snabb, trygg och professionell.",
      ],
      role: "SEO, Frontend, UX & UI-design",
      client: "Scooterkoll",
      industry: "Elscooter-reparation",
      media: {
        hero: {
          src: "hero-viewport.webp",
          alt: "Scooterkoll startsida, hero med offertformulär och 365+ reparerade scootrar",
        },
        mobile: [],
        fullPage: {
          src: "page-home.webp",
          alt: "Hela Scooterkoll-startsida från topp till botten",
        },
        fullPageCopy: {
          eyebrow: "Hela sidan",
          heading: "Scrolla igenom hela berättelsen.",
          support:
            "Dra eller scrolla inne i ramen för att se sidan från topp till botten.",
        },
      },
      seo: {
        title: "Scooterkoll. SEO, Frontend & UX/UI",
        description:
          "Case: Scooterkoll, hur en tydligare hemsida gjorde elscooter-reparation i Gävle enkelt att boka.",
      },
    },
  },
  {
    slug: "halimapearl",
    name: "HalimaPearl",
    tagline: "En GoHighLevel-hemsida för ett modevarumärke.",
    description:
      "GoHighLevel-hemsida för HalimaPearl: en plattform som visar kollektionerna, stärker varumärket och öppnar nya marknader.",
    siteUrl: "https://halimapearl.com",
    githubUrl: "",
    tags: ["GoHighLevel", "UX/UI", "Varumärke"],
    year: 2025,
    stack: ["GoHighLevel", "UX & UI-design"],
    image: "hero-viewport.webp",
    imageAlt: "HalimaPearl startsida, hero med Modesty Is Fashion mot sidentyg",
    detail: {
      overview: [
        "När vi först mötte HalimaPearl drevs verksamheten nästan helt av word of mouth. Kvinnor i Gambia hörde talas om hennes kläder genom vänner och familj, och kollektionerna spreds snabbt från hand till hand.",
        "Men med ett växande intresse kom också behovet av något större. Hur skulle hon kunna nå fler kunder, bortom de som redan kände till henne?",
      ],
      challenge: [
        "Ryktet räckte inte längre. Utan en tydlig digital plats riskerade varumärket att stanna lokalt, trots att intresset växte och kollektionerna redan vandrade från hand till hand.",
      ],
      solution: [
        "Vi hjälpte HalimaPearl att ta nästa steg. Genom GoHighLevel byggde vi en professionell digital närvaro där hennes varumärke kunde växa på riktigt, en plattform som visar kollektionerna, stärker varumärkets identitet och öppnar dörrar för nya marknader.",
      ],
      results: [
        "Idag säljer hon inte bara i Gambia, utan även till närliggande länder på den afrikanska kontinenten. Hennes resa är ett exempel på hur ett starkt varumärke och rätt digitalt stöd kan ta ett lokalt initiativ, och förvandla det till något mycket större.",
      ],
      role: "GoHighLevel, UX & UI-design",
      client: "HalimaPearl",
      industry: "Mode & varumärke",
      media: {
        hero: {
          src: "hero-viewport.webp",
          alt: "HalimaPearl startsida, hero med Modesty Is Fashion mot sidentyg",
        },
        mobile: [],
        fullPage: {
          src: "page-collection.webp",
          alt: "HalimaPearl kimono-kollektion, produktlista från topp till botten",
        },
        fullPageCopy: {
          eyebrow: "Kollektion",
          heading: "Bläddra i kollektionen, precis som en kund gör.",
          support:
            "Sök, filtrera och sortera bland kimonos, dra eller scrolla inne i ramen.",
        },
      },
      seo: {
        title: "HalimaPearl. GoHighLevel",
        description:
          "Case: HalimaPearl, hur en GoHighLevel-hemsida tog ett lokalt modevarumärke från Gambia till fler marknader.",
      },
    },
  },
  {
    slug: "ventilationskoll",
    name: "Ventilationskoll",
    tagline: "SEO, frontend och UX/UI-design för ett ventilationsföretag.",
    description:
      "Hemsida för Ventilationskoll: tydlig prisinformation och smidig onlinebokning, byggd för att dra in kunder.",
    siteUrl: "https://ventilationskoll.se",
    githubUrl: "",
    tags: ["Frontend", "UX/UI", "SEO"],
    year: 2025,
    stack: ["SEO", "Frontend", "UX & UI-design"],
    image: "hero-viewport.webp",
    imageAlt: "Ventilationskoll startsida, hero med pris från 2095 kr och kundomdömen",
    detail: {
      overview: [
        "Ventilationskoll kom till oss med ett tydligt mål: de behövde en hemsida som inte bara såg bra ut, utan som faktiskt hjälpte dem att få in kunder. Besökarna skulle enkelt kunna hitta prisinformation och smidigt boka direkt online.",
      ],
      challenge: [
        "Snyggt räcker inte. Utan tydliga priser och enkel bokning blir hemsidan en visitkort, istället för en kanal som faktiskt tar emot kunder.",
      ],
      solution: [
        "Vi tog fram en lösning som förenklar både för företaget och deras kunder. En användarvänlig design, tydlig struktur och funktioner som gör att informationen alltid finns nära till hands.",
      ],
      results: [
        "En hemsida som idag inte bara speglar Ventilationskolls tjänster, utan också driver tillväxt. På kort tid har sidan genererat över 14 000 visningar, och fungerar nu som en självklar kanal för nya kunder.",
      ],
      role: "SEO, Frontend, UX & UI-design",
      client: "Ventilationskoll",
      industry: "Ventilation",
      media: {
        hero: {
          src: "hero-viewport.webp",
          alt: "Ventilationskoll startsida, hero med pris från 2095 kr och kundomdömen",
        },
        mobile: [],
        fullPage: {
          src: "page-home.webp",
          alt: "Hela Ventilationskoll-startsida från topp till botten",
        },
        fullPageCopy: {
          eyebrow: "Hela sidan",
          heading: "Scrolla igenom hela berättelsen.",
          support:
            "Dra eller scrolla inne i ramen för att se sidan från topp till botten.",
        },
      },
      seo: {
        title: "Ventilationskoll. SEO, Frontend & UX/UI",
        description:
          "Case: Ventilationskoll, hur en hemsida med tydliga priser och onlinebokning drev över 14 000 visningar.",
      },
    },
  },
  {
    slug: "premium-honey-blends",
    name: "Premium Honey Blends",
    tagline: "En Shopify-butik för en honungsleverantör.",
    description:
      "Shopify-butik för Premium Honey Blends: live lagerstatus och beställningar dygnet runt, utan att något försvinner i chatten.",
    siteUrl: "https://premiumhoneyblends.com",
    githubUrl: "",
    tags: ["Shopify", "E-handel", "Varumärke"],
    year: 2026,
    stack: ["Shopify"],
    image: "hero-viewport.png",
    imageAlt:
      "Premium Honey Blends startsida, mörk hero med honungsburkar och Handla nu-knapp",
    detail: {
      overview: [
        "Kunden ville lansera sin första hemsida. Fram till dess drevs försäljningen via kontakter och sociala medier, ett upplägg som fungerade, tills det blev för stort att hålla i handen.",
        "Med tiden blev det jobbigt att hålla koll på alla meddelanden och kontakter, samt att hålla koll på antal produkter i lager.",
      ],
      challenge: [
        "Beställningar försvann bland meddelanden. Lagerstatus fanns i huvudet, inte i systemet. När intresset växte behövdes något mer hållbart än chatt och manuella listor.",
      ],
      solution: [
        "Vi byggde en vacker Shopify-butik där alla kan gå in och lägga sin beställning. Lagerstatus uppdateras live, och kunden säljer endast det som finns tillgängligt, utan att behöva jaga svar i inkorgen.",
      ],
      results: [
        "Nu kan kunder lägga beställningar dag och natt utan att en enda order försvinner bland alla meddelanden. Butiken håller koll på lagret, så att verksamheten kan växa utan kaos.",
      ],
      role: "Shopify-butik, UX & UI-design",
      client: "Premium Honey Blends",
      industry: "E-handel / Livsmedel",
      media: {
        hero: {
          src: "hero-viewport.png",
          alt: "Premium Honey Blends startsida i desktop, hero med honungsburkar mot blomsteräng",
        },
        feature: {
          src: "feature-product.png",
          alt: "Produktsektion med Power Honey Blend-burk i naturmiljö och text om naturlig honung och örter",
        },
        mobile: [
          {
            src: "mobile-1.png",
            alt: "Mobil startsida, hero med honungsburkar och bästsäljare under",
          },
          {
            src: "mobile-2.png",
            alt: "Mobil produktsida, alla honungsblends listade med pris",
          },
          {
            src: "mobile-3.png",
            alt: "Mobil kontaktsida. Vi svarar på allt, med kontaktformulär",
          },
        ],
        fullPage: {
          src: "page-full.png",
          alt: "Premium Honey Blends-sidan från topp till botten",
        },
        fullPageCopy: {
          eyebrow: "Hela sidan",
          heading: "Scrolla igenom hela berättelsen.",
          support:
            "Dra eller scrolla inne i ramen för att se sidan från topp till botten.",
        },
        desktop: {
          src: "products-viewport.png",
          alt: "Produktsidan i desktop, tre honungsblends med produktkort under",
        },
        desktopCopy: {
          eyebrow: "Butik",
          heading: "Live lager, beställningar dygnet runt.",
          support:
            "Shopify som håller koll på lagret och tar emot ordrar utan att något drunknar i chatten.",
        },
      },
      seo: {
        title: "Premium Honey Blends. Shopify",
        description:
          "Case: Premium Honey Blends, hur en Shopify-butik ersatte chattförsäljning med live lager och ordrar dygnet runt.",
      },
    },
  },
  {
    slug: "alkama",
    name: "ALKAMA",
    tagline: "En flerspråkig WooCommerce-butik för ett industriföretag.",
    description:
      "Flerspråkig WooCommerce-butik för Alkama Industry: fakturabetalning, självbetjäning och lokal SEO i Norden.",
    siteUrl: "",
    githubUrl: "",
    tags: ["WooCommerce", "Polylang", "B2B"],
    year: 2026,
    stack: ["WooCommerce", "Polylang", "PHP"],
    image: "hero-viewport.png",
    imageAlt: "ALKAMA startsida, hero med bästsäljare i webbutiken",
    detail: {
      overview: [
        "Alkama Industry har sedan 2004 byggt verksamheten på högt förtroende och personliga relationer. Men den manuella, telefonbaserade modellen skapade flaskhalsar när ägandet bytte generation.",
        "Intäkterna begränsades av hur mycket tid ägaren kunde lägga på telefonbeställningar. Höga administrativa kostnader och språkbarriärer bromsade tillväxten i Norge och Finland. Kunskapen låg i manuella register, svårt för nya ägare att ge samma personliga känsla, och svårt att möta kunder som förväntar sig att handla digitalt.",
      ],
      challenge: [
        "Telefonen räckte inte längre. Utan digital struktur blev tillväxt i Norden dyr, långsam och beroende av en persons tid, samtidigt som relationerna som byggt varumärket riskerade att gå förlorade.",
      ],
      solution: [
        "Målet var att översätta 20 års rykte till en friktionsfri digital upplevelse. Continuity-first UX: en ren, industriell layout som inköpare känner igen, inklusive fakturabetalning digitaliserad så att bokföringen automatiseras utan att tappa den förtroendebaserade känslan. Strategisk lokalisering med Polylang och anpassad PHP: tekniska dokument, fakturor och SEO riktade mot varje marknad, inklusive nynorska för den norska industrisektorn. Admin-automation: självbetjäningsportal för ombeställning på två klick och SEO-optimerade landningssidor som gör hemsidan till en leadgenerator dygnet runt.",
      ],
      results: [
        "En WooCommerce-butik på svenska, finska och norska som behåller Alkamas förtroende, samtidigt som beställningar, språk och administration skalas utan att allt går via telefonen.",
      ],
      role: "WooCommerce, lokalisering & UX/UI",
      client: "Alkama Industry",
      industry: "B2B / Industri",
      media: {
        hero: {
          src: "hero-viewport.png",
          alt: "ALKAMA startsida, hero med bästsäljare i webbutiken",
        },
        mobile: [],
        desktop: {
          src: "hero-viewport.png",
          alt: "ALKAMA startsida i desktop, bästsäljare och företagskonto-CTA",
        },
        desktopCopy: {
          eyebrow: "B2B-butik",
          heading: "Tre språk, samma förtroende.",
          support:
            "WooCommerce med Polylang, fakturaflöde och självbetjäning för ombeställning.",
        },
      },
      seo: {
        title: "ALKAMA. WooCommerce & Polylang",
        description:
          "Case: ALKAMA, flerspråkig WooCommerce-butik som digitaliserade 20 års B2B-förtroende för Norden.",
      },
    },
  },
  {
    slug: "uniclean",
    name: "UniClean",
    tagline: "En WordPress-hemsida för ett städföretag.",
    description:
      "WordPress-hemsida för UniClean: tjänster, ungefärliga priser och förväntningar synliga från start, så teamet kan fokusera på jobbet.",
    siteUrl: "",
    githubUrl: "",
    tags: ["WordPress", "Elementor", "Lokalt"],
    year: 2026,
    stack: ["WordPress", "Elementor"],
    image: "hero-viewport.png",
    imageAlt: "UniClean startsida, hero med prisoffertformulär",
    detail: {
      overview: [
        "Lucas hade drivit en framgångsrik lokal verksamhet med starkt rykte i flera år. Men när kundbasen växte blev bristen på en strukturerad onboarding en flaskhals.",
        "Teamet lade för mycket tid på att svara på samma frågor manuellt, i stället för att fokusera på själva arbetet.",
      ],
      challenge: [
        "Ryktet drog in kunder, men varje ny förfrågan krävde samma manuella förklaringar. Utan en tydlig digital startpunkt blev onboarding långsam och dyr i tid.",
      ],
      solution: [
        "Jag byggde en hemsida som fungerar som en informationshub dygnet runt. Genom att tydligt visa tjänster, ungefärliga priser och vad kunden kan förvänta sig filtrerar och utbildar hemsidan blivande kunder automatiskt.",
        "Riktiga Google-recensioner hämtas in live på hemsidan, så nya besökare ser betyg och omdömen direkt, utan att teamet behöver uppdatera något för hand.",
      ],
      results: [
        "Onboardingprocessen blev smidigare, företaget sparar administrativ tid, och kundupplevelsen blir klarare redan innan första samtalet.",
      ],
      role: "Design & WordPress-bygge (Elementor)",
      client: "UniClean",
      industry: "Lokal service",
      media: {
        hero: {
          src: "hero-viewport.png",
          alt: "UniClean startsida, hero med prisoffertformulär",
        },
        feature: {
          src: "booking-viewport.png",
          alt: "Så bokar du hos UniClean, fyra steg från klick till städning",
        },
        mobile: [
          {
            src: "mobile-1.png",
            alt: "UniClean mobil startsida, hero med offertformulär och Google-betyg",
          },
          {
            src: "mobile-2.png",
            alt: "UniClean mobil, utmärkelse och bild på städare i skolsal",
          },
          {
            src: "mobile-3.png",
            alt: "UniClean mobil, mission och vision med fönsterputsning i bild",
          },
        ],
        fullPage: {
          src: "page-full.png",
          alt: "Hela UniClean-startsidan från topp till botten",
        },
        fullPageCopy: {
          eyebrow: "Hela sidan",
          heading: "Scrolla igenom hela berättelsen.",
          support:
            "Dra eller scrolla inne i ramen för att se sidan från topp till botten.",
        },
        desktop: {
          src: "reviews-viewport.png",
          alt: "UniClean recensionssektion. 4.9 i betyg från 58 Google-recensioner, hämtat live",
        },
        desktopCopy: {
          eyebrow: "Förtroende",
          heading: "Riktiga omdömen, hämtade live från Google.",
          support:
            "58 recensioner och 4.9 i snittbetyg syns direkt på hemsidan, utan att någon behöver uppdatera det för hand.",
        },
      },
      seo: {
        title: "UniClean. WordPress & Elementor",
        description:
          "Case: UniClean, hur en WordPress-hemsida blev en 24/7-informationshub och sparade tid i onboarding.",
      },
    },
  },
  {
    slug: "shanasheel",
    name: "Shanasheel",
    tagline: "En tvåspråkig WordPress-hemsida för ett fastighetsbolag.",
    description:
      "Hemsida för Shanasheel Al-Asima: fastighet, hållbarhet och investeringar, byggd i WordPress med Elementor.",
    siteUrl: "https://shanasheel.se",
    githubUrl: "",
    tags: ["WordPress", "Elementor", "Fastighet"],
    year: 2025,
    stack: ["WordPress", "Elementor", "TranslatePress"],
    image: "hero-viewport.png",
    imageAlt: "Shanasheel startsida med Akkad Residential City i hero",
    detail: {
      overview: [
        "Shanasheel Al-Asima behövde mer än en vanlig företagswebb. De behövde en plats där investerare, familjer och partners kunde känna tyngden i Akkad Residential City, och samtidigt förstå hela bolaget: avfall, solenergi och jordbruk.",
        "Jag formgav och byggde hemsidan i WordPress med Elementor, med tydliga sektioner, starka bilder och en berättelse som leder besökaren från första intrycket till nästa steg.",
      ],
      challenge: [
        "Budskapet var stort: lyxboende, hållbarhet och engagemang i Irak, på två språk. Utan en klar berättelse riskerade hemsidan att bli en lista med tjänster i stället för en resa man vill följa.",
      ],
      solution: [
        "Jag byggde en lång, lugn startsida kring Akkad: hero, investeringsresa, nyheter, hustyper och storytelling-block. Tjänstesidan fick samma ton, fyra affärsområden i bild och text. Allt i Elementor, med arabiska och engelska via TranslatePress.",
      ],
      results: [
        "En live-hemsida på shanasheel.se som Digital Koll står bakom, där Shanasheel kan visa projekt, ta emot intresse och berätta sin historia på två språk.",
      ],
      role: "Design & WordPress-bygge (Elementor)",
      client: "Shanasheel Al-Asima",
      industry: "Fastighet & hållbarhet",
      media: {
        hero: {
          src: "hero-viewport.png",
          alt: "Shanasheel-hero med Akkad Residential City",
        },
        feature: {
          src: "realestate-viewport.png",
          alt: "Shanasheel fastighetssida. Type A, B och C med planlösningar för Akkad",
        },
        mobile: [
          {
            src: "mobile-1.png",
            alt: "Shanasheel startsida i mobil. Akkad-hero",
          },
          {
            src: "mobile-2.png",
            alt: "Shanasheel mobil. Type A med planlösning och 300 kvm",
          },
          {
            src: "mobile-3.png",
            alt: "Shanasheel mobil. Om Shanasheel Al-Asima och företagets historia",
          },
        ],
        fullPage: {
          src: "page-home.png",
          alt: "Hela Shanasheel-startsida från topp till botten",
        },
        fullPageCopy: {
          eyebrow: "Hela sidan",
          heading: "Scrolla igenom hela berättelsen.",
          support:
            "Startsida från hero till footer, dra eller scrolla inne i ramen.",
        },
        desktop: {
          src: "journey-viewport.png",
          alt: "Shanasheel, fastighet, solenergi, jordbruk och återvinning i fyra ikoner",
        },
        desktopCopy: {
          eyebrow: "Verksamheten",
          heading: "Fyra spår, en gemensam ton.",
          support:
            "Fastighet, solenergi, jordbruk och återvinning, samma visuella språk genom hela hemsidan.",
        },
      },
      seo: {
        title: "Shanasheel. WordPress & Elementor",
        description:
          "Case: Shanasheel Al-Asima, hur jag designade och byggde en tvåspråkig WordPress-hemsida kring Akkad Residential City.",
      },
    },
  },
  {
    slug: "fcvaxjo",
    name: "FC Växjö",
    tagline: "Den tidigare hemsidan för en fotbollsförening i Växjö.",
    description:
      "Hemsida för FC Växjö: nyheter, träningstider, galleri och kontakt, med klubbens svart-guld-identitet i centrum.",
    siteUrl: "https://fcvaxjo.se",
    githubUrl: "",
    tags: ["Webbdesign", "UX/UI", "Förening"],
    year: 2023,
    stack: ["One.com", "UX & UI-design"],
    image: "hero-viewport.png",
    imageAlt: "FC Växjö startsida, hero med klubbmärke och plan",
    detail: {
      overview: [
        "FC Växjö har sedan 1989 samlat ungdomar kring fotboll, gemenskap och integration i Växjö. Föreningen behövde en hemsida som kändes som klubben, inte som en generisk mall.",
        "Hemsidan skulle bära klubbmärket, visa nyheter och träningstider, samla bilder från verksamheten och göra det enkelt för föräldrar, partners och sponsorer att ta kontakt.",
      ],
      challenge: [
        "Utan en tydlig digital plats riskerade klubbens historia, schema och gemenskap att stanna i Facebook-inlägg och mun-till-mun, svårt för nya familjer och samarbetspartners att hitta rätt.",
      ],
      solution: [
        "Jag formgav och byggde en hemsida med klubbens svarta och guldiga uttryck: stark hero med emblem, nyheter och träningstider på startsidan, om-sida med historia och utmärkelser, galleri, samt kontakt och sponsorformulär.",
      ],
      results: [
        "En live-hemsida på fcvaxjo.se där medlemmar, föräldrar och partners hittar nyheter, tider, bilder och kontakt, med en identitet som matchar föreningen på planen.",
      ],
      role: "Design & webbutveckling",
      client: "FC Växjö",
      industry: "Fotbollsförening",
      media: {
        hero: {
          src: "hero-viewport.png",
          alt: "FC Växjö startsida, hero med klubbmärke mot gräsplan",
        },
        feature: {
          src: "gallery-viewport.png",
          alt: "FC Växjö galleri, foton från lag, matcher och aktiviteter",
        },
        mobile: [
          {
            src: "mobile-1.png",
            alt: "FC Växjö mobil startsida, hero med klubbmärke",
          },
          {
            src: "mobile-2.png",
            alt: "FC Växjö mobil. Om FC Växjö med klubbens historia",
          },
          {
            src: "mobile-3.png",
            alt: "FC Växjö mobil, kontaktuppgifter och klubbledare",
          },
        ],
        desktop: {
          src: "about-viewport.png",
          alt: "Om FC Växjö, klubbmärke, historia och utmärkelser",
        },
        desktopCopy: {
          eyebrow: "Identitet",
          heading: "Historia och utmärkelser, synliga på riktigt.",
          support:
            "Från PARS och ARYO till FC Växjö 2008, plus stipendier och integrationspris i en tydlig berättelse.",
        },
      },
      seo: {
        title: "FC Växjö. Webbdesign",
        description:
          "Case: FC Växjö, hur en klubbhemsida med svart-guld-identitet blev digital hemmaplan för nyheter, träning och gemenskap.",
      },
    },
  },
]);

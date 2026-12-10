import { expect, test, type Page } from "@playwright/test";
import { expectReadableText } from "./support/readable";
import {
  THEMES,
  WIDTHS,
  allProjects,
  hasPicture,
  expectNoSidewaysScroll,
  expectTheme,
  returningVisitor,
} from "./support/site";

const SITE = "https://marceldeluca.se";
const projects = allProjects();
const pictured = projects.filter(hasPicture);
const pageOf = (slug: string) => `/projects/${slug}/`;

/**
 * Every project page is built by the same component, so the check that a
 * page can be read at every width and in both themes runs on a few projects
 * that between them cover each kind of case (#160):
 * - fcvaxjo-app: the fullest case (numbers, the system's parts, a role table)
 *   and the most technologies
 * - fcvaxjo-reborn: a recorded walkthrough
 * - job-look: a case without a role and a client
 * - brandsakerhetskoll: the longest name
 */
const READABLE_SAMPLE = [
  "fcvaxjo-app",
  "fcvaxjo-reborn",
  "job-look",
  "brandsakerhetskoll",
].map((slug) => {
  const project = pictured.find((project) => project.slug === slug);
  if (!project) {
    throw new Error(
      `${slug} is in the sample of project pages but is not a project with a picture. Pick another project of the same kind.`,
    );
  }
  return project;
});

const escaped = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** The address with the site's version query on the end ("…webp?v=…"). */
const versioned = (address: string) =>
  new RegExp(`^${escaped(address)}\\?v=\\w+$`);

/** The links to the projects before and after, at the foot of a project page. */
const adjacent = (page: Page) =>
  page.getByRole("navigation", { name: "Fler projekt" });

/** What a crawler or a share preview reads in the page's head. */
const head = (page: Page) => ({
  description: page.locator('head meta[name="description"]'),
  canonical: page.locator('head link[rel="canonical"]'),
  og: (name: string) => page.locator(`head meta[property="og:${name}"]`),
  twitter: (name: string) => page.locator(`head meta[name="twitter:${name}"]`),
});

test.describe("Projektsidorna", () => {
  for (const theme of THEMES) {
    test.describe(`${theme === "light" ? "ljust" : "mörkt"} tema`, () => {
      for (const project of READABLE_SAMPLE) {
        test(`${project.name}: innehållet syns och går att läsa, alla bredder`, async ({
          page,
        }) => {
          const { detail } = project;
          await returningVisitor(page, { chose: theme });
          await page.setViewportSize({ width: WIDTHS[0], height: 900 });
          await page.goto(pageOf(project.slug));
          await expectTheme(page, theme);

          const main = page.getByRole("main");
          for (const width of WIDTHS) {
            await test.step(`${width} px`, async () => {
              await page.setViewportSize({ width, height: 900 });

              await expect(page.getByRole("banner")).toBeVisible();
              await expect(page.getByRole("contentinfo")).toBeVisible();
              await expect(
                main.getByRole("heading", {
                  level: 1,
                  name: project.name,
                  exact: true,
                }),
              ).toBeVisible();
              await expect(
                main.getByText(project.tagline, { exact: true }).first(),
              ).toBeVisible();
              await expect(
                main.getByText(detail.overview[0], { exact: true }).first(),
              ).toBeVisible();
              await expect(
                main.getByRole("img", { name: detail.media.hero.alt, exact: true }).first(),
              ).toBeVisible();

              const stack = main.getByRole("region", {
                name: "Det här använde jag",
              });
              for (const item of project.stack) {
                await expect(
                  stack.getByText(item, { exact: true }),
                ).toBeVisible();
              }

              const texts = [
                ...(detail.challenge ?? []),
                ...(detail.solution ?? []),
                ...(detail.results ?? []),
              ];
              for (const text of texts) {
                await expect(
                  main.getByText(text, { exact: true }).first(),
                ).toBeVisible();
              }
              for (const image of [
                ...detail.media.mobile,
                ...(detail.media.gallery ?? []),
              ]) {
                await expect(
                  main.getByRole("img", { name: image.alt, exact: true }).first(),
                ).toBeVisible();
              }

              await expect(adjacent(page)).toBeVisible();
              await expect(
                main.getByRole("heading", { name: "Vill du prata mer?" }),
              ).toBeVisible();

              await expectNoSidewaysScroll(page);
              await expectReadableText(main);
            });
          }
        });
      }
    });
  }

  test("ett case har sina delar: rubriker, texter och teknik (UniClean Partners)", async ({
    page,
  }) => {
    await page.goto(pageOf("uniclean-partners"));
    const main = page.getByRole("main");

    await expect(
      main.getByRole("heading", { level: 1, name: "UniClean Partners" }),
    ).toBeVisible();
    await expect(
      main.getByText("En Next.js-hemsida för en städapp."),
    ).toBeVisible();
    for (const name of [
      "Det här använde jag",
      "Utmaning & lösning",
      "Utmaningen",
      "Lösningen",
      "Vad det ledde till",
    ]) {
      await expect(main.getByRole("heading", { name, exact: true })).toBeVisible();
    }
    await expect(
      main.getByText("UniCleans förra hemsida var byggd för att ta emot offertförfrågningar."),
    ).toBeVisible();
    await expect(
      main.getByText("Kunder och städare går från hemsidan direkt till appen."),
    ).toBeVisible();
    const stack = main.getByRole("region", { name: "Det här använde jag" });
    await expect(stack.getByRole("listitem")).toHaveText([
      "React",
      "Next.js",
      "TypeScript",
      "Tailwind CSS",
      "Hostinger",
    ]);
    await expect(
      main.getByRole("link", { name: "malakdeluca@gmail.com" }),
    ).toHaveAttribute("href", "mailto:malakdeluca@gmail.com");
    await expect(main.getByRole("link", { name: "Läs CV" })).toHaveAttribute(
      "href",
      "/cv/",
    );
  });

  test("ett case kan ha siffror, systemets delar och en rolltabell (FC Växjö App)", async ({
    page,
  }) => {
    await page.goto(pageOf("fcvaxjo-app"));
    const main = page.getByRole("main");

    await expect(
      main.getByText("En klubbapp där allt bakom skärmen är byggt i Java."),
    ).toBeVisible();
    const stack = main.getByRole("region", { name: "Det här använde jag" });
    await expect(stack.getByRole("listitem").first()).toHaveText("Java");

    const numbers = main.getByRole("region", { name: "Så stort är bygget" });
    await expect(numbers.getByRole("listitem")).toHaveText([
      "Över 20 000 rader Java, testerna inräknade",
      "Över 800 automatiska tester av Java-delen",
      "Över 100 ändringar, var och en i en egen pull request",
    ]);

    const flow = main.getByRole("region", {
      name: "Tre delar, och Java i mitten",
    });
    await expect(flow.getByRole("heading", { level: 3 })).toHaveText([
      "Appen i telefonen",
      "Mitt Java-API",
      "Databasen",
    ]);
    const javaCode = flow.getByRole("link", { name: "Se Java-koden på GitHub" });
    await expect(javaCode).toHaveAttribute(
      "href",
      "https://github.com/DelucaGit/FC-Vaxjo-Mobile-App/tree/master/API",
    );
    await expect(javaCode).toHaveAttribute("target", "_blank");

    const roles = main.getByRole("table", { name: "Vem får göra vad" });
    await expect(roles.getByRole("columnheader")).toHaveText([
      "Vad",
      "Tränare",
      "Spelare",
      "Förälder",
      "Ordförande",
      "Admin",
    ]);
    await expect(roles.getByRole("rowheader")).toHaveCount(7);
    // A right says how far it reaches, and "Nej" is a word, not just a colour.
    await expect(
      roles.getByRole("row", { name: /^Begära ledigt/ }).getByRole("cell"),
    ).toHaveText(["Nej", "För sig själv", "För sina barn", "Nej", "Nej"]);
    await expect(
      roles
        .getByRole("row", { name: /^Lägga till spelare/ })
        .getByRole("cell"),
    ).toHaveText(["Sina lag", "Nej", "Nej", "Alla lag", "Alla lag"]);

    // On a phone the table scrolls inside its own frame, not the page.
    await page.setViewportSize({ width: WIDTHS[0], height: 900 });
    await expect(roles).toBeVisible();
    await expectNoSidewaysScroll(page);

    // A project without these parts has none of them.
    await page.goto(pageOf("uniclean-partners"));
    await expect(main.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(main.getByRole("table")).toHaveCount(0);
    await expect(
      main.getByRole("region", { name: "Så stort är bygget" }),
    ).toHaveCount(0);
  });

  test("knapparna till hemsidan och koden finns bara när projektet har dem", async ({
    page,
  }) => {
    const main = page.getByRole("main");

    // Live site and code
    await page.goto(pageOf("uniclean-partners"));
    const visit = main.getByRole("link", { name: "Besök sidan: UniClean Partners" });
    await expect(visit).toHaveAttribute("href", "https://uniclean.nu");
    await expect(visit).toHaveAttribute("target", "_blank");
    const code = main.getByRole("link", { name: "Kod på GitHub: UniClean Partners" });
    await expect(code).toHaveAttribute(
      "href",
      "https://github.com/DelucaGit/UniClean-Website",
    );
    await expect(code).toHaveAttribute("target", "_blank");

    // Code but no live site
    await page.goto(pageOf("sabaah-al-wuruud"));
    await expect(main.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(main.getByRole("link", { name: /^Besök sidan/ })).toHaveCount(0);
    await expect(main.getByRole("link", { name: /^Kod på GitHub/ })).toHaveCount(1);

    // Neither
    await page.goto(pageOf("alkama"));
    await expect(main.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(main.getByRole("link", { name: /^Besök sidan/ })).toHaveCount(0);
    await expect(main.getByRole("link", { name: /^Kod på GitHub/ })).toHaveCount(0);
  });

  test("varje projekt med hemsida har knappen dit, och inget annat projekt har den", async ({
    page,
  }) => {
    for (const project of projects) {
      await page.goto(pageOf(project.slug));
      const visit = page
        .getByRole("main")
        .getByRole("link", { name: `Besök sidan: ${project.name}`, exact: true });
      if (project.siteUrl) {
        await expect(visit).toHaveAttribute("href", project.siteUrl);
      } else {
        await expect(
          page.getByRole("main").getByRole("heading", { level: 1 }),
        ).toBeVisible();
        await expect(visit).toHaveCount(0);
      }
    }
  });

  test("Job Looks film har ingen spelare, UniCleans har kvar sin", async ({
    page,
  }) => {
    await page.goto(pageOf("job-look"));
    const still = page.getByRole("main").locator("video");
    await expect(still).toHaveCount(1);
    await expect(still).not.toHaveAttribute("controls");
    await expect(still).toHaveAttribute("disablepictureinpicture");
    await expect(still).toHaveCSS("pointer-events", "none");
    await expect(still).toHaveAttribute("autoplay");
    await expect(still).toHaveAttribute("loop");

    await page.goto(pageOf("uniclean-partners"));
    const film = page.getByRole("main").locator("video");
    await expect(film).toHaveAttribute("controls");
    await expect(film).not.toHaveCSS("pointer-events", "none");
  });

  test("bilden av hela sidan går att skrolla inne i sitt fönster (TakKoll)", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(pageOf("takkoll"));
    const main = page.getByRole("main");
    await expect(
      main.getByRole("heading", { name: "Scrolla igenom hela berättelsen." }),
    ).toBeVisible();

    const picture = main.getByRole("img", {
      name: pictured.find((project) => project.slug === "takkoll")!.detail.media
        .fullPage!.alt,
      exact: true,
    });
    await picture.scrollIntoViewIfNeeded();
    const before = await picture.boundingBox();
    const pageBefore = await page.evaluate(() => window.scrollY);

    // The pointer is over the picture and the visitor turns the wheel
    await page.mouse.move(before!.x + 200, Math.max(before!.y, 0) + 150);
    for (let notch = 0; notch < 5; notch++) {
      await page.mouse.wheel(0, 100);
      await page.waitForTimeout(100);
    }

    await expect
      .poll(async () => (await picture.boundingBox())!.y)
      .toBeLessThan(before!.y - 300);
    expect(await page.evaluate(() => window.scrollY)).toBe(pageBefore);
  });

  test("länken tillbaka går till projektarkivet", async ({ page }) => {
    await page.goto(pageOf(projects[3].slug));
    await page
      .getByRole("main")
      .getByRole("link", { name: "Alla projekt", exact: true })
      .click();
    await expect(page).toHaveURL(/\/projects\/$/);
    await expect(
      page.getByRole("heading", { level: 1, name: "Alla projekt" }),
    ).toBeVisible();
  });
});

test.describe("Föregående och nästa projekt", () => {
  test("ordningen är arkivets: nyast först", () => {
    const years = projects.map((project) => project.year);
    expect(years).toEqual([...years].sort((a, b) => b - a));
  });

  test("varje projektsida länkar till projektet före och efter", async ({
    page,
  }) => {
    for (const [index, project] of projects.entries()) {
      await page.goto(pageOf(project.slug));
      const nav = adjacent(page);
      const previous = nav.getByRole("link", { name: /^Föregående projekt/ });
      const next = nav.getByRole("link", { name: /^Nästa projekt/ });

      if (index === 0) {
        await expect(nav).toBeVisible();
        await expect(previous).toHaveCount(0);
      } else {
        const before = projects[index - 1];
        await expect(previous).toHaveAccessibleName(
          new RegExp(`^Föregående projekt:?\\s+${escaped(before.name)}`),
        );
        await expect(previous).toHaveAttribute("href", pageOf(before.slug));
      }

      if (index === projects.length - 1) {
        await expect(next).toHaveCount(0);
        await expect(
          nav.getByRole("link", { name: /Se alla projekt/ }),
        ).toHaveAttribute("href", "/projects/");
      } else {
        const after = projects[index + 1];
        await expect(next).toHaveAccessibleName(
          new RegExp(`^Nästa projekt:?\\s+${escaped(after.name)}`),
        );
        await expect(next).toHaveAttribute("href", pageOf(after.slug));
      }
    }
  });

  test("nästa och föregående leder fram och tillbaka mellan två projekt", async ({
    page,
  }) => {
    const [first, second] = projects;
    await page.goto(pageOf(first.slug));

    await adjacent(page).getByRole("link", { name: /^Nästa projekt/ }).click();
    await expect(page).toHaveURL(new RegExp(`${pageOf(second.slug)}$`));
    await expect(
      page.getByRole("heading", { level: 1, name: second.name, exact: true }),
    ).toBeVisible();

    await adjacent(page)
      .getByRole("link", { name: /^Föregående projekt/ })
      .click();
    await expect(page).toHaveURL(new RegExp(`${pageOf(first.slug)}$`));
    await expect(
      page.getByRole("heading", { level: 1, name: first.name, exact: true }),
    ).toBeVisible();
  });
});

test.describe("Projektsidornas metadata", () => {
  test("ett case har titel, beskrivning, kanonisk adress och delningsbild (UniClean Partners)", async ({
    page,
  }) => {
    await page.goto(pageOf("uniclean-partners"));
    const meta = head(page);
    const title = "UniClean Partners. Ny hemsida i Next.js";
    const description =
      "Case: UniClean Partners. Ny hemsida i Next.js som vägleder kunder och städare till UniCleans nya app.";
    const address = `${SITE}/projects/uniclean-partners/`;
    // Versioned like every other picture on the site, so no stale copy is shared
    const image = versioned(`${SITE}/projects/uniclean-partners/studio-hero.webp`);

    await expect(page).toHaveTitle(`${title} | Marcel Deluca`);
    await expect(meta.description).toHaveAttribute("content", description);
    await expect(meta.canonical).toHaveAttribute("href", address);
    await expect(meta.og("title")).toHaveAttribute("content", title);
    await expect(meta.og("description")).toHaveAttribute("content", description);
    await expect(meta.og("url")).toHaveAttribute("content", address);
    await expect(meta.og("type")).toHaveAttribute("content", "article");
    await expect(meta.og("image")).toHaveAttribute("content", image);
    await expect(meta.og("image:alt")).toHaveAttribute(
      "content",
      "UniCleans nya startsida i ett webbläsarfönster och i en telefon",
    );
    await expect(meta.twitter("card")).toHaveAttribute(
      "content",
      "summary_large_image",
    );
    await expect(meta.twitter("title")).toHaveAttribute("content", title);
    await expect(meta.twitter("image")).toHaveAttribute("content", image);
  });

  test("varje projektsida har sin egen titel, beskrivning, adress och bild", async ({
    page,
  }) => {
    const titles = new Set<string>();
    for (const project of pictured) {
      await page.goto(pageOf(project.slug));
      const meta = head(page);
      const title = project.detail.seo.title ?? project.name;
      const address = `${SITE}${pageOf(project.slug)}`;

      await expect(page).toHaveTitle(`${title} | Marcel Deluca`);
      await expect(meta.description).toHaveAttribute(
        "content",
        project.detail.seo.description,
      );
      await expect(meta.canonical).toHaveAttribute("href", address);
      await expect(meta.og("title")).toHaveAttribute("content", title);
      await expect(meta.og("url")).toHaveAttribute("content", address);
      await expect(meta.og("type")).toHaveAttribute("content", "article");
      // The data names the main picture by its file name in the project's
      // folder in public/projects/.
      const shared = (await meta.og("image").getAttribute("content")) ?? "";
      const path = new URL(shared).pathname;
      expect(shared).toMatch(versioned(`${SITE}${path}`));
      expect(path).toMatch(new RegExp(`^/projects/[^/]+/${escaped(project.image)}$`));
      await expect(meta.twitter("image")).toHaveAttribute("content", shared);
      // The share picture is a file the site really serves
      const picture = await page.request.get(path);
      expect(picture.ok(), `${path} is served`).toBe(true);
      titles.add(await page.title());
    }
    expect(titles.size).toBe(pictured.length);
  });

  test("projektarkivet har titel, beskrivning och kanonisk adress", async ({
    page,
  }) => {
    await page.goto("/projects/");
    const meta = head(page);
    const description =
      "Alla projekt, webbappar, hemsidor och system som Marcel Deluca har byggt.";
    await expect(page).toHaveTitle("Projekt | Marcel Deluca");
    await expect(meta.description).toHaveAttribute("content", description);
    await expect(meta.canonical).toHaveAttribute("href", `${SITE}/projects/`);
    await expect(meta.og("title")).toHaveAttribute("content", "Projekt");
    await expect(meta.og("url")).toHaveAttribute("content", `${SITE}/projects/`);
    await expect(meta.og("type")).toHaveAttribute("content", "website");
  });

  test("sitemap.xml har arkivet och varje projektsida", async ({ request }) => {
    const response = await request.get("/sitemap.xml");
    expect(response.ok()).toBe(true);
    const xml = await response.text();
    const addresses = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
      (match) => match[1],
    );

    expect(addresses).toContain(`${SITE}/projects/`);
    expect(addresses).toContain(`${SITE}/projects/uniclean-partners/`);
    expect(addresses).toContain(`${SITE}/projects/fcvaxjo/`);
    const projectPages = addresses.filter((address) =>
      /\/projects\/[^/]+\/$/.test(address),
    );
    expect(projectPages).toEqual(
      projects.map((project) => `${SITE}${pageOf(project.slug)}`),
    );
  });
});

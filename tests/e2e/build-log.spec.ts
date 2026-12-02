import { expect, test, type Locator, type Page } from "@playwright/test";
import {
  BUILD_LOG_SITE,
  SWITCHED_OFF_REPOSITORY,
  SWITCHED_ON_REPOSITORY,
  fixedBuildLog,
  pullRequestHref,
  shownDates,
} from "./support/build-log-site";
import {
  THEMES,
  WIDTHS,
  allProjects,
  expectNoSidewaysScroll,
  expectTheme,
  projectBuiltIn,
  returningVisitor,
} from "./support/site";

const switchedOn = projectBuiltIn(SWITCHED_ON_REPOSITORY);
const switchedOff = projectBuiltIn(SWITCHED_OFF_REPOSITORY);
const merges = fixedBuildLog[SWITCHED_ON_REPOSITORY];
const pageOf = (slug: string) => `/projects/${slug}/`;
const repositoryOf = (githubUrl: string) =>
  githubUrl.replace("https://github.com/", "");
const withoutEntries = allProjects().find(
  (project) => !(repositoryOf(project.githubUrl) in fixedBuildLog),
)!;

const colourOf = (locator: Locator) =>
  locator.evaluate((element) => getComputedStyle(element).color);

const buildLog = (page: Page) =>
  page.getByRole("region", { name: "Så har det byggts" });

const buildLogLines = (page: Page) =>
  buildLog(page).getByRole("list").getByRole("listitem");

test.describe("Så har det byggts", () => {
  test.use({ baseURL: BUILD_LOG_SITE });

  test("projektdatan slår på byggloggen för ett repo men inte för ett annat", () => {
    expect(switchedOn.buildLog?.repository).toBe(SWITCHED_ON_REPOSITORY);
    expect(switchedOff.buildLog).toBeUndefined();
  });

  test("visar varje merge med datum och rad, äldst först, som länk till sin pull request @webkit", async ({
    page,
  }) => {
    await page.goto(pageOf(switchedOn.slug));

    const part = buildLog(page);
    await expect(part.getByText("Bygget", { exact: true })).toBeVisible();
    await expect(
      part.getByRole("heading", { level: 2, name: "Så har det byggts" }),
    ).toBeVisible();

    const lines = buildLogLines(page);
    await expect(lines).toHaveCount(merges.length);
    for (const [index, merge] of merges.entries()) {
      const line = lines.nth(index);
      await expect(line.locator("time")).toHaveText(shownDates[index]);
      await expect(line.getByRole("link")).toHaveText(merge.line);
      await expect(line.getByRole("link")).toHaveAttribute(
        "href",
        pullRequestHref(SWITCHED_ON_REPOSITORY, merge.number),
      );
    }
  });

  test("den senaste står sist och är märkt Senast", async ({ page }) => {
    await page.goto(pageOf(switchedOn.slug));
    const lines = buildLogLines(page);
    await expect(
      buildLog(page).getByText("Senast", { exact: true }),
    ).toHaveCount(1);
    await expect(
      lines.last().getByText("Senast", { exact: true }),
    ).toBeVisible();
    await expect(lines.last().getByRole("link")).toHaveText(
      merges.at(-1)!.line,
    );
  });

  test("är den sista delen av caset, före länkarna till fler projekt", async ({
    page,
  }) => {
    await page.goto(pageOf(switchedOn.slug));
    const headings = await page
      .getByRole("main")
      .getByRole("heading", { level: 2 })
      .allTextContents();
    expect(headings.at(-2)).toBe("Så har det byggts");
    expect(headings.at(-1)).toBe("Vill du prata mer?");
    const partBottom = (await buildLog(page).boundingBox())!;
    const neighbours = (await page
      .getByRole("navigation", { name: "Fler projekt" })
      .boundingBox())!;
    expect(neighbours.y).toBeGreaterThanOrEqual(
      partBottom.y + partBottom.height,
    );
  });

  for (const theme of THEMES) {
    test(`en titel som står i portfolioradens ställe är dämpad, ${theme === "light" ? "ljust" : "mörkt"} tema`, async ({
      page,
    }) => {
      await returningVisitor(page, { chose: theme });
      await page.goto(pageOf(switchedOn.slug));
      await expectTheme(page, theme);

      const lines = buildLogLines(page);
      const standIn = merges.findIndex((merge) => merge.fromTitle);
      const ownLine = merges.findIndex((merge) => !merge.fromTitle);
      const mutedColour = await colourOf(lines.nth(standIn).locator("time"));

      expect(await colourOf(lines.nth(standIn).getByRole("link"))).toBe(
        mutedColour,
      );
      expect(await colourOf(lines.nth(ownLine).getByRole("link"))).not.toBe(
        mutedColour,
      );
    });
  }

  test("syns inte för ett projekt som inte har slagit på byggloggen, fast filen har rader för dess repo", async ({
    page,
  }) => {
    await page.goto(pageOf(switchedOff.slug));
    await expect(
      page.getByRole("heading", { level: 1, name: switchedOff.name }),
    ).toBeVisible();
    await expect(buildLog(page)).toHaveCount(0);
    await expect(
      page.getByText(fixedBuildLog[SWITCHED_OFF_REPOSITORY][0].line),
    ).toHaveCount(0);
  });

  test("syns inte för ett projekt utan rader", async ({ page }) => {
    await page.goto(pageOf(withoutEntries.slug));
    await expect(
      page.getByRole("heading", { level: 1, name: withoutEntries.name }),
    ).toBeVisible();
    await expect(buildLog(page)).toHaveCount(0);
  });

  test("hela listan syns utan JavaScript", async ({ browser }) => {
    const context = await browser.newContext({
      baseURL: BUILD_LOG_SITE,
      javaScriptEnabled: false,
    });
    const page = await context.newPage();
    await page.goto(pageOf(switchedOn.slug));
    const lines = buildLogLines(page);
    await expect(lines).toHaveCount(merges.length);
    for (const [index, merge] of merges.entries()) {
      await lines.nth(index).scrollIntoViewIfNeeded();
      await expect(lines.nth(index).getByRole("link")).toBeVisible();
      await expect(lines.nth(index).getByRole("link")).toHaveText(merge.line);
    }
    await expect(
      lines.last().getByText("Senast", { exact: true }),
    ).toBeVisible();
    await context.close();
  });

  for (const width of WIDTHS) {
    test(`datum och rad trängs inte, ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(pageOf(switchedOn.slug));
      const lines = buildLogLines(page);
      await lines.first().scrollIntoViewIfNeeded();

      for (const index of merges.keys()) {
        const date = (await lines.nth(index).locator("time").boundingBox())!;
        const line = (await lines.nth(index).getByRole("link").boundingBox())!;
        expect(line.x).toBeGreaterThanOrEqual(date.x + date.width);
        expect(line.x + line.width).toBeLessThanOrEqual(width);
      }
      await expectNoSidewaysScroll(page);
    });
  }
});

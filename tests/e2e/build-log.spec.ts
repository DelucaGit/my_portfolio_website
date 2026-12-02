import { expect, test, type Locator, type Page } from "@playwright/test";
import {
  BUILD_LOG_SITE,
  OLDER_MERGE_COUNT,
  SWITCHED_OFF_REPOSITORY,
  SWITCHED_ON_REPOSITORY,
  fixedBuildLog,
  pullRequestHref,
  shownDates,
} from "./support/build-log-site";
import { NEW_PROJECT_REPOSITORY, newProject } from "./support/new-project";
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
const SHOWN_AT_FIRST = 10;
const shownAtFirst = merges.slice(-SHOWN_AT_FIRST);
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

const showOlder = (page: Page) =>
  buildLog(page).getByRole("button", { name: /^Visa \d+ äldre$/ });

test.describe("Så har det byggts", () => {
  test.use({ baseURL: BUILD_LOG_SITE });

  test("projektdatan slår på byggloggen för ett repo men inte för ett annat", () => {
    expect(switchedOn.buildLog?.repository).toBe(SWITCHED_ON_REPOSITORY);
    expect(switchedOff.buildLog).toBeUndefined();
  });

  test("visar de tio senaste med datum och rad, äldst först, som länk till sin pull request @webkit", async ({
    page,
  }) => {
    await page.goto(pageOf(switchedOn.slug));

    const part = buildLog(page);
    await expect(part.getByText("Bygget", { exact: true })).toBeVisible();
    await expect(
      part.getByRole("heading", { level: 2, name: "Så har det byggts" }),
    ).toBeVisible();

    const lines = buildLogLines(page);
    await expect(lines).toHaveCount(SHOWN_AT_FIRST);
    const datedFrom = SHOWN_AT_FIRST - shownDates.length;
    for (const [index, merge] of shownAtFirst.entries()) {
      const line = lines.nth(index);
      if (index >= datedFrom) {
        await expect(line.locator("time")).toHaveText(
          shownDates[index - datedFrom],
        );
      }
      await expect(line.getByRole("link")).toHaveText(merge.line);
      await expect(line.getByRole("link")).toHaveAttribute(
        "href",
        pullRequestHref(SWITCHED_ON_REPOSITORY, merge.number),
      );
    }
  });

  test("en knapp visar tio äldre åt gången ovanför, tills alla syns", async ({
    page,
  }) => {
    await page.goto(pageOf(switchedOn.slug));
    const lines = buildLogLines(page);

    await expect(showOlder(page)).toHaveText("Visa 10 äldre");
    await showOlder(page).click();
    await expect(lines).toHaveCount(2 * SHOWN_AT_FIRST);
    await expect(lines.first().getByRole("link")).toHaveText(
      merges.at(-2 * SHOWN_AT_FIRST)!.line,
    );
    await expect(lines.last().getByRole("link")).toHaveText(
      merges.at(-1)!.line,
    );

    const left = merges.length - 2 * SHOWN_AT_FIRST;
    await expect(showOlder(page)).toHaveText(`Visa ${left} äldre`);
    await showOlder(page).click();
    await expect(lines).toHaveCount(merges.length);
    await expect(lines.first().getByRole("link")).toHaveText(merges[0].line);
    await expect(showOlder(page)).toHaveCount(0);
    await expect(
      lines.last().getByText("Senast", { exact: true }),
    ).toBeVisible();
  });

  test("knappen går att använda med tangentbordet", async ({ page }) => {
    await page.goto(pageOf(switchedOn.slug));
    await showOlder(page).focus();
    await page.keyboard.press("Enter");
    await expect(buildLogLines(page)).toHaveCount(2 * SHOWN_AT_FIRST);
  });

  test("har ingen knapp när projektet har tio merges eller färre", async ({
    page,
  }) => {
    const fewer = fixedBuildLog[NEW_PROJECT_REPOSITORY];
    expect(fewer.length).toBeLessThanOrEqual(SHOWN_AT_FIRST);
    await page.goto(pageOf(newProject().slug));
    await expect(buildLogLines(page)).toHaveCount(fewer.length);
    await expect(buildLog(page).getByRole("button")).toHaveCount(0);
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
      const standIn = shownAtFirst.findIndex((merge) => merge.fromTitle);
      const ownLine = shownAtFirst.findIndex((merge) => !merge.fromTitle);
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

  test("hela listan syns utan JavaScript, utan knapp", async ({ browser }) => {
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
    await expect(showOlder(page)).toHaveCount(0);
    expect(merges.length).toBe(OLDER_MERGE_COUNT + shownDates.length);
    await context.close();
  });

  for (const width of WIDTHS) {
    test(`datum och rad trängs inte, ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(pageOf(switchedOn.slug));
      const lines = buildLogLines(page);
      await lines.first().scrollIntoViewIfNeeded();

      for (const index of shownAtFirst.keys()) {
        const date = (await lines.nth(index).locator("time").boundingBox())!;
        const line = (await lines.nth(index).getByRole("link").boundingBox())!;
        expect(line.x).toBeGreaterThanOrEqual(date.x + date.width);
        expect(line.x + line.width).toBeLessThanOrEqual(width);
      }
      const button = (await showOlder(page).boundingBox())!;
      expect(button.x).toBeGreaterThanOrEqual(0);
      expect(button.x + button.width).toBeLessThanOrEqual(width);
      expect(button.height).toBeGreaterThanOrEqual(44);
      await expectNoSidewaysScroll(page);
    });
  }
});

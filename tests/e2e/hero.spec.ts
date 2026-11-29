import { expect, test, type Page } from "@playwright/test";
import {
  expectNoSidewaysScroll,
  scrollSettled,
  wheelUntil,
} from "./support/site";

const SENTENCE = "Jag bygger appar för webb och mobil med React och Java.";
const FLOW =
  "Så jobbar jag: ett riktigt arbete från GitHub, från uppgift till publicerad";
const STEPS = [
  "Uppgift",
  "Gren",
  "Kod",
  "Tester",
  "Pull request",
  "Publicerad",
];
const REPOSITORY = "https://github.com/DelucaGit/FC-Vaxjo-Mobile-App";

/** The hero is the part of the start page that carries the big sentence. */
const hero = (page: Page) => page.getByRole("region", { name: SENTENCE });

/** The hero flow: the panel with one real piece of work, step by step. */
const flow = (page: Page) =>
  hero(page).getByRole("figure", { name: FLOW, exact: true });

/**
 * The panel's steps, from "Uppgift" to "Publicerad": the items of the panel's
 * own list, not those of a list inside a step (the commits).
 */
const steps = (page: Page) =>
  flow(page).getByRole("list").first().locator("> li");

/**
 * Which steps a visitor can see right now, in order: "110000" while the
 * third is still to come, "111111" when all six are there. The steps are in
 * the page from the start and come in by going from see-through to solid,
 * which `toBeVisible` does not notice, so this asks how each step's text is
 * painted: a step counts once none of its text is see-through. Text that is
 * kept from screen readers is only there for the play ("Körs", which gives
 * way to "Godkända") and is left out.
 */
const stepsShowing = (page: Page) =>
  steps(page).evaluateAll((items) => {
    const seeThrough = (element: Element) => {
      if (getComputedStyle(element).visibility !== "visible") return true;
      let opacity = 1;
      for (let at: Element | null = element; at; at = at.parentElement) {
        opacity *= Number(getComputedStyle(at).opacity);
      }
      return opacity < 0.05;
    };
    const hasOwnText = (element: Element) =>
      [...element.childNodes].some(
        (node) => node.nodeType === Node.TEXT_NODE && node.textContent?.trim(),
      );
    return items
      .map((item) => {
        const texts = [item, ...item.querySelectorAll("*")].filter(
          (element) =>
            hasOwnText(element) && !element.closest('[aria-hidden="true"]'),
        );
        return texts.length > 0 && !texts.some(seeThrough) ? "1" : "0";
      })
      .join("");
  });

const ALL_SHOWING = "1".repeat(STEPS.length);

/** The panel shows the real work, with its links to GitHub. */
async function expectTheRealWork(page: Page) {
  await expect(
    flow(page).getByText("Så jobbar jag", { exact: true }),
  ).toBeVisible();
  await expect(
    flow(page).getByText(
      "Varje ändring planeras och testas innan den publiceras.",
    ),
  ).toBeVisible();
  await expect(steps(page)).toContainText(STEPS);

  const task = steps(page).first();
  await expect(
    task.getByText(
      "Spelare och föräldrar ska kunna begära ledigt från en träning eller match.",
    ),
  ).toBeVisible();
  await expect(
    task.getByRole("link", {
      name: "#210 API: create, list and withdraw leave requests",
    }),
  ).toHaveAttribute("href", `${REPOSITORY}/issues/210`);
  await expect(task.getByText("22 nov 09:56", { exact: true })).toBeVisible();

  await expect(
    steps(page)
      .nth(1)
      .getByText("task/210-leave-requests-api", { exact: true }),
  ).toBeVisible();

  const code = steps(page).nth(2);
  await expect(code.getByRole("listitem")).toHaveText([
    "451df26[#210] Add access tests for leave requests",
    "ee7575a[#210] Add leave requests table and my endpoints",
  ]);
  await expect(
    code.getByText("Testerna skrevs först.", { exact: true }),
  ).toBeVisible();

  const tests = steps(page).nth(3);
  await expect(tests.getByText("Godkända", { exact: true })).toBeVisible();
  await expect(
    tests.getByText("Backend tests och Known-gap tests", { exact: true }),
  ).toBeVisible();

  // The number, the sentence, the branch and the time are each their own element.
  await expect(steps(page).nth(4)).toContainText(
    "#226 Sammanfogad med master 22 nov 14:55",
  );
  await expect(
    steps(page)
      .nth(5)
      .getByText("Render driftsätter API:et när testerna är gröna.", {
        exact: true,
      }),
  ).toBeVisible();

  await expect(
    flow(page).getByRole("link", { name: "DelucaGit/FC-Vaxjo-Mobile-App" }),
  ).toHaveAttribute("href", REPOSITORY);
}

async function expectHeroTextAndButtons(page: Page) {
  await expect(
    page.getByRole("heading", { level: 1, name: SENTENCE }),
  ).toBeVisible();
  await expect(hero(page).getByText("Öppen för jobb · Växjö")).toBeVisible();
  await expect(
    hero(page).getByText(
      "Jag söker en fast anställning där jag får växa i ett team.",
    ),
  ).toBeVisible();
  await expect(hero(page).getByRole("link", { name: "Läs CV" })).toBeVisible();
  await expect(
    hero(page).getByRole("link", { name: "Se projekten" }),
  ).toBeVisible();
}

/** Two pictures of the hero, a moment apart, are exactly the same. */
async function expectHeroToStandStill(page: Page) {
  await page.waitForTimeout(1200);
  const first = await hero(page).screenshot({ animations: "allow" });
  await page.waitForTimeout(700);
  const second = await hero(page).screenshot({ animations: "allow" });
  expect(first.equals(second), "the hero changed between two pictures").toBe(
    true,
  );
}

test.describe("Heron på startsidan", () => {
  test("säger vem Marcel är och har knapparna Läs CV och Se projekten @webkit", async ({
    page,
  }) => {
    await page.goto("/");
    await expectHeroTextAndButtons(page);
  });

  test("Läs CV går till CV-sidan", async ({ page }) => {
    await page.goto("/");
    await hero(page).getByRole("link", { name: "Läs CV" }).click();
    await expect(page).toHaveURL(/\/cv\/$/);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });

  test("Se projekten skrollar ner till projekten", async ({ page }) => {
    await page.goto("/");
    await hero(page).getByRole("link", { name: "Se projekten" }).click();
    await expect(page).toHaveURL(/#projekt$/);
    await expect
      .poll(async () => {
        const box = await page.locator("#projekt").boundingBox();
        return box ? Math.round(box.y) : Infinity;
      })
      .toBeLessThan(200);
  });

  test("har inga block för tjänster, omdömen eller bokning", async ({
    page,
  }) => {
    await page.goto("/");
    const main = page.getByRole("main");
    await expect(main.getByRole("link", { name: /boka/i })).toHaveCount(0);
    await expect(main.getByRole("heading", { name: /tjänster/i })).toHaveCount(
      0,
    );
    await expect(main.getByRole("heading", { name: /omdömen/i })).toHaveCount(
      0,
    );
  });
});

test.describe("Arbetsflödet i heron", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("står till höger om texten på en bred skärm", async ({ page }) => {
    await page.goto("/");
    const text = await page
      .getByRole("heading", { level: 1, name: SENTENCE })
      .boundingBox();
    const panel = await flow(page).boundingBox();
    if (!text || !panel) throw new Error("the hero is not whole");

    expect(panel.x).toBeGreaterThanOrEqual(text.x + text.width);
    // Side by side: the panel starts above the bottom of the sentence.
    expect(panel.y).toBeLessThan(text.y + text.height);
    await expectNoSidewaysScroll(page);
  });

  test("visar ett riktigt arbete från GitHub, från uppgift till publicerad", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(steps(page)).toHaveCount(STEPS.length);
    await expectTheRealWork(page);
  });

  test("stegen kommer ett i taget, en gång, och sedan står panelen still", async ({
    page,
  }) => {
    test.setTimeout(90_000);
    await page.goto("/");

    // While it plays the first steps are there and the last ones are not.
    await expect
      .poll(() => stepsShowing(page), { timeout: 10_000 })
      .toMatch(/^1*0+$/);
    await expect
      .poll(() => stepsShowing(page), { timeout: 30_000 })
      .toBe(ALL_SHOWING);
    await expectHeroToStandStill(page);

    // It does not start again when the visitor scrolls away and comes back.
    await page.mouse.wheel(0, 1600);
    await scrollSettled(page);
    await wheelUntil(page, () => page.evaluate(() => window.scrollY === 0), {
      step: -200,
    });
    await scrollSettled(page);
    expect(await stepsShowing(page)).toBe(ALL_SHOWING);
    await expectHeroToStandStill(page);
    expect(await stepsShowing(page)).toBe(ALL_SHOWING);
  });

  test("med minskad rörelse visas alla steg direkt och heron står still", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await expectHeroTextAndButtons(page);
    await expect(steps(page)).toHaveCount(STEPS.length);

    expect(await stepsShowing(page)).toBe(ALL_SHOWING);
    await expectHeroToStandStill(page);
    expect(await stepsShowing(page)).toBe(ALL_SHOWING);
  });

  test("när besökaren sparar data visas alla steg direkt och heron står still", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      Object.defineProperty(Navigator.prototype, "connection", {
        configurable: true,
        get: () => ({ saveData: true }),
      });
    });
    await page.goto("/");
    await expectHeroTextAndButtons(page);
    await expect(steps(page)).toHaveCount(STEPS.length);

    expect(await stepsShowing(page)).toBe(ALL_SHOWING);
    await expectHeroToStandStill(page);
    expect(await stepsShowing(page)).toBe(ALL_SHOWING);
  });
});

test.describe("Arbetsflödet på en liten bärbar skärm", () => {
  test.use({ viewport: { width: 1280, height: 720 } });

  test("hela panelen får plats på skärmen under menyn", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    const menu = await page.getByRole("banner").boundingBox();
    const panel = await flow(page).boundingBox();
    const screen = page.viewportSize();
    if (!menu || !panel || !screen) throw new Error("the hero is not whole");

    expect(panel.y).toBeGreaterThanOrEqual(menu.y + menu.height);
    expect(panel.y + panel.height).toBeLessThanOrEqual(screen.height);
    await expect(steps(page).last()).toBeInViewport({ ratio: 1 });
  });

  test("varje commit står på en rad", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    const commits = steps(page).nth(2).getByRole("listitem");
    await expect(commits).toHaveCount(2);
    const first = await commits.first().boundingBox();
    const second = await commits.last().boundingBox();
    const hash = await commits.last().getByText("ee7575a").boundingBox();
    if (!first || !second || !hash) throw new Error("the commits are not whole");

    // One line each: a commit is no taller than its own hash, give or take.
    expect(first.height).toBeLessThan(hash.height * 1.5);
    expect(second.height).toBeLessThan(hash.height * 1.5);
  });
});

test.describe("Arbetsflödet i mobil", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test("ligger under texten och knapparna", async ({ page }) => {
    await page.goto("/");
    await expectHeroTextAndButtons(page);
    const buttons = await hero(page)
      .getByRole("link", { name: "Se projekten" })
      .boundingBox();
    const panel = await flow(page).boundingBox();
    if (!buttons || !panel) throw new Error("the hero is not whole");

    expect(panel.y).toBeGreaterThanOrEqual(buttons.y + buttons.height);
    await expectNoSidewaysScroll(page);
  });
});

test.describe("Heron utan JavaScript", () => {
  test.use({
    javaScriptEnabled: false,
    viewport: { width: 1440, height: 900 },
  });

  test("visar texten, knapparna och arbetsflödets alla steg och länkar", async ({
    page,
  }) => {
    await page.goto("/");
    await expectHeroTextAndButtons(page);
    await expect(steps(page)).toHaveCount(STEPS.length);
    await expectTheRealWork(page);
    expect(await stepsShowing(page)).toBe(ALL_SHOWING);
  });

  test("knapparna är vanliga länkar som fungerar", async ({ page }) => {
    await page.goto("/");
    await expect(
      hero(page).getByRole("link", { name: "Se projekten" }),
    ).toHaveAttribute("href", "/#projekt");
    await hero(page).getByRole("link", { name: "Läs CV" }).click();
    await expect(page).toHaveURL(/\/cv\/$/);
  });
});

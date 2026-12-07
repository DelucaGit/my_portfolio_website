import { existsSync, readdirSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { expect, type Locator, type Page } from "@playwright/test";
import {
  projects as projectData,
  type Project,
  type ProjectMedia,
} from "@/data/projects";
import { site } from "@/data/site";
import {
  getAllProjects,
  getFeaturedProject,
  type ProjectView,
} from "@/lib/projects";

/**
 * A project exactly as it stands in src/data/projects.ts: what the tests hold
 * the built site against. This file is the only one in tests/ that reads the
 * data file (lint enforces it); the specs get the type and the projects from
 * here. It hands out the data file's entries unchanged. The project layer
 * gives one project `siteStatus: "ended"` in the tests' build with an ended
 * project (the test scenario's `endedProject`); that status is not in what this file hands
 * out.
 */
export type { Project };

export type PicturedProject = Project & {
  image: string;
  imageAlt: string;
  detail: { media: ProjectMedia };
};

export const hasPicture = (project: Project): project is PicturedProject =>
  Boolean(project.image && project.imageAlt && project.detail.media);

/** The project's own data for a view. */
function dataOf(view: ProjectView): Project {
  const project = projectData.find(({ slug }) => slug === view.slug);
  if (!project) throw new Error(`No project data for "${view.slug}"`);
  return project;
}

/**
 * The project as the project layer hands it to the site: its view, with the
 * derived facts (site state, walkthrough, case link).
 */
export function viewOf(project: Project): ProjectView {
  const view = getAllProjects().find(({ slug }) => slug === project.slug);
  if (!view) throw new Error(`No project view for "${project.slug}"`);
  return view;
}

/**
 * Shared helpers for every Playwright suite. Later tickets extend this file:
 * add widths, routes or visitor actions here instead of in each spec.
 */

/** The widths the design must hold at (PRD #52). */
export const WIDTHS = [390, 768, 1024, 1440, 1920] as const;

export type Theme = "light" | "dark";
export type ThemeChoice = Theme | "system";
export const THEMES: readonly Theme[] = ["light", "dark"];

/** The page colour a visitor sees in each theme (`--bg` in the design). */
export const PAGE_COLOUR: Record<Theme, string> = {
  light: "rgb(247, 246, 242)",
  dark: "rgb(20, 19, 16)",
};

/** The switcher's button names, as a visitor reads them. */
export const THEME_BUTTON: Record<ThemeChoice, string> = {
  system: "Följ systemet",
  light: "Ljust",
  dark: "Mörkt",
};

/** Where the visitor's theme choice is remembered on the device. */
const THEME_STORAGE_KEY = "tyngdlos-tema";

const OUT_DIR = join(process.cwd(), "out");

/**
 * Every page in the built site, read from `out/` ("/", "/cv/", "/projects/x/" …).
 * New pages are picked up without touching the tests.
 */
export function allRoutes(): string[] {
  if (!existsSync(OUT_DIR)) {
    throw new Error(
      "out/ is missing. Run `npm run build` (or `npm run test:e2e`) first.",
    );
  }
  const routes: string[] = [];
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.name.startsWith("_")) continue;
      const full = join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name === "index.html") {
        const rel = relative(OUT_DIR, dir).split(sep).join("/");
        routes.push(rel ? `/${rel}/` : "/");
      }
    }
  };
  walk(OUT_DIR);
  return routes.filter((route) => route !== "/404/").sort();
}

export function keyRoutes(): string[] {
  const routes = allRoutes();
  const firstUnder = (prefix: string) =>
    routes.find((route) => route.startsWith(prefix) && route !== prefix);
  return [
    "/",
    "/cv/",
    "/projects/",
    firstUnder("/projects/"),
    firstUnder("/services/"),
    "/ideer/",
    firstUnder("/ideer/"),
  ].filter((route): route is string => Boolean(route));
}

/** The label beside a project's name in the list: "Kund" or "Eget projekt". */
export function madeForLabel(project: Project): string {
  return site.projects.splitView.madeFor[project.madeFor];
}

/**
 * The featured project: the one the project layer names, with its data.
 * Change `featuredProject` in src/data/site.ts and the tests follow.
 */
export function featuredProject(): Project {
  return dataOf(getFeaturedProject());
}

/** The featured project's walkthrough, if it has one, from its view. */
export function featuredWalkthrough(): ProjectView["walkthrough"] {
  return getFeaturedProject().walkthrough;
}

/**
 * The card for the featured project at the top of the project section. A
 * copy of the site that features another project names that project.
 */
export function featuredCard(
  page: Page,
  project: Project = featuredProject(),
): Locator {
  return page
    .locator("#projekt")
    .getByRole("article", { name: project.name })
    .filter({ hasText: "Utvalt" });
}

/** The recorded walkthrough in the featured card's browser window. */
export function featuredFilm(page: Page): Locator {
  return featuredCard(page).getByRole("img", { name: /^Inspelad genomgång/ });
}

const filmTime = (film: Locator) =>
  film.evaluate((video: HTMLVideoElement) => video.currentTime);

/** The film is moving: its picture is further along a moment later. */
export async function expectFilmPlaying(film: Locator) {
  const before = await filmTime(film);
  await expect
    .poll(() => filmTime(film), { timeout: 15_000 })
    .toBeGreaterThan(before);
}

/** The film stands still: it has stopped and stays where it is. */
export async function expectFilmStill(film: Locator) {
  await expect
    .poll(() => film.evaluate((video: HTMLVideoElement) => video.paused))
    .toBe(true);
  const before = await filmTime(film);
  await film.page().waitForTimeout(600);
  expect(await filmTime(film)).toBe(before);
}

/**
 * The visitor scrolls until `share` (0 to 1) of the element's height has come
 * up over the bottom edge of the window.
 */
export async function scrollUntilShowing(
  page: Page,
  target: Locator,
  share: number,
) {
  await target.evaluate((element, wanted) => {
    const box = element.getBoundingClientRect();
    const top = box.top + window.scrollY;
    window.scrollTo(0, top - window.innerHeight + box.height * wanted);
  }, share);
  const viewport = page.viewportSize();
  if (!viewport) throw new Error("scrollUntilShowing: no viewport");
  await expect
    .poll(async () => {
      const box = await target.boundingBox();
      return box ? Math.round((viewport.height - box.y) / box.height / 0.05) : -1;
    })
    .toBe(Math.round(share / 0.05));
}

// ── The split view (project names + preview window) ──

/** The width the split view starts at; below it the projects are rows. */
export const SPLIT_FROM = 1024;

/**
 * How many projects the start page lists under the featured one: the start
 * page shows `homeProjectCount` (src/data/site.ts), the featured one included.
 */
export const HOME_LIST_LENGTH = site.homeProjectCount - 1;

/**
 * The projects a start page lists under `featured`, worked out here from the
 * data and not asked of the project layer: newest first by year, without the
 * featured project, `HOME_LIST_LENGTH` of them. `listedFirst` stands before
 * the data file's projects, as a test scenario's new project does; among
 * projects of the same year the one listed first comes first.
 */
export function homeListFrom(
  featured: Project,
  listedFirst: readonly Project[] = [],
): Project[] {
  return [...listedFirst, ...projectData]
    .sort((a, b) => b.year - a.year)
    .filter((project) => project.slug !== featured.slug)
    .slice(0, HOME_LIST_LENGTH);
}

/** The projects under the featured one on the start page, with their data. */
export function homeProjects(): Project[] {
  return homeListFrom(featuredProject());
}

/** The name of the split view's list in the project archive (/projects/). */
export const ARCHIVE_LIST = "Alla projekt";

/**
 * Every project, in the order the archive lists them (the project layer's
 * order), each with its data.
 */
export function allProjects(): Project[] {
  return getAllProjects().map(dataOf);
}

/** A split view's list of projects. On the start page it is called "Fler projekt". */
export function projectList(page: Page, name = "Fler projekt"): Locator {
  return page.getByRole("list", { name, exact: true });
}

/** The links in a split view's list, one per project, in order. */
export function projectLinks(page: Page, name?: string): Locator {
  return projectList(page, name).getByRole("link");
}

/** The split view's preview window (only there from SPLIT_FROM). */
export function previewWindow(page: Page): Locator {
  return page.getByRole("complementary", {
    name: "Förhandsvisning av valt projekt",
  });
}

const READ_CASE = "Läs caset: ";

/**
 * The name of the project the preview window shows right now, read from its
 * "Läs caset: …" button.
 */
export async function previewedProject(page: Page): Promise<string> {
  const name = await previewWindow(page)
    .getByRole("link", { name: new RegExp(`^${READ_CASE}`) })
    .getAttribute("aria-label");
  return (name ?? "").slice(READ_CASE.length);
}

/**
 * Notes every project the preview window shows from now on, in order, the
 * one it shows right now first. Returns a function that hands out the list
 * so far.
 *
 * It listens inside the page for every change of the "Läs caset: …" button,
 * so a project that is active for a single frame is in the list. Looking
 * from the test with `previewedProject` now and then can miss such a project.
 * A project stands twice in the list if the window came back to it.
 */
export async function notePreviewedProjects(
  page: Page,
): Promise<() => Promise<string[]>> {
  await previewWindow(page).evaluate((pane, readCase) => {
    const seen: string[] = [];
    const look = () => {
      const label = pane
        .querySelector(`a[aria-label^="${readCase}"]`)
        ?.getAttribute("aria-label");
      if (!label) return;
      const name = label.slice(readCase.length);
      if (seen.at(-1) !== name) seen.push(name);
    };
    look();
    new MutationObserver(look).observe(pane, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ["aria-label"],
    });
    (window as unknown as { previewedProjects: string[] }).previewedProjects =
      seen;
  }, READ_CASE);
  return () =>
    page.evaluate(
      () =>
        (window as unknown as { previewedProjects: string[] })
          .previewedProjects,
    );
}

export type FocusedProject = {
  /** The case link of the project the focus is on, or null if it is on none. */
  caseHref: string | null;
  /** How far down the page was scrolled when the focus got there (px). */
  scrolledTo: number;
};

/**
 * Notes where the focus goes from now on: on which project (its name in a
 * list, or a button in the preview window while the window shows it) and how
 * far the page was scrolled at that moment. Returns a function that hands
 * out the latest one.
 *
 * It is noted inside the page, when the focus moves. A look from the test
 * comes some frames later, and a page that glides has moved on by then.
 */
export async function noteFocusedProject(
  page: Page,
): Promise<() => Promise<FocusedProject>> {
  await previewWindow(page).evaluate((pane, readCase) => {
    document.addEventListener("focusin", (event) => {
      const target = event.target as Element;
      const link = pane.contains(target)
        ? pane.querySelector(`a[aria-label^="${readCase}"]`)
        : target.closest("ol a");
      (window as unknown as { focusedProject: FocusedProject }).focusedProject =
        {
          caseHref: link?.getAttribute("href") ?? null,
          scrolledTo: window.scrollY,
        };
    });
  }, READ_CASE);
  return () =>
    page.evaluate(
      () =>
        (window as unknown as { focusedProject: FocusedProject })
          .focusedProject,
    );
}

/**
 * The preview window shows this project: its buttons are about it, its
 * screenshot is on screen and its name is the marked one in the list.
 */
export async function expectPreviewing(
  page: Page,
  project: Project,
  listName?: string,
) {
  const pane = previewWindow(page);
  await expect(
    pane.getByRole("link", { name: READ_CASE + project.name, exact: true }),
  ).toBeVisible();
  await expect(
    pane.getByRole("img", { name: `Skärmbild av ${project.name}`, exact: true }),
  ).toBeVisible();
  await expect(
    projectList(page, listName).locator('[aria-current="true"]'),
  ).toContainText(project.name);
}

/** How far down the page is scrolled right now (px). */
export const scrollY = (page: Page) => page.evaluate(() => window.scrollY);

/** How far the page can still be scrolled, up and down (px). */
export const roomToScroll = (page: Page) =>
  page.evaluate(() => ({
    up: window.scrollY,
    down:
      document.documentElement.scrollHeight -
      window.innerHeight -
      window.scrollY,
  }));

/** The page has stopped moving (the smooth scroll has caught up). */
export async function scrollSettled(page: Page) {
  let last = -1;
  await expect
    .poll(
      async () => {
        const now = await scrollY(page);
        const still = now === last;
        last = now;
        return still;
      },
      // Long enough for a page that still glides to have moved a pixel.
      { intervals: [150] },
    )
    .toBe(true);
}

/**
 * The visitor turns the mouse wheel, a notch at a time, until `done` says
 * stop. A negative `step` scrolls up.
 *
 * The pause between two notches is short on purpose. Sending a notch and
 * asking `done` already take about 100 ms together (twice that in WebKit),
 * so a longer pause only made the long scrolls slow: the page was scrolled
 * at 300 px a second and two tests ran into the time limit when the machine
 * was busy. The page still moves at most `step` px between two looks.
 *
 * Give it a `done` that stays true once it is true ("the list has come up",
 * "we are at this project or past it"). A `done` that is true only for a
 * stretch of the page can be missed: a busy machine glides further between
 * two looks and carries the page past the stretch.
 */
export async function wheelUntil(
  page: Page,
  done: () => Promise<boolean>,
  { step = 70, pause = 30, notches = 400 } = {},
) {
  for (let n = 0; n < notches; n++) {
    if (await done()) return;
    await page.mouse.wheel(0, step);
    await page.waitForTimeout(pause);
  }
  throw new Error("wheelUntil: turned the wheel to the end without getting there");
}

/**
 * How many frames `wheelAndGlide` waits for the page to start moving. At an
 * end of the page the wheel moves nothing, and the wait ends here.
 */
const FRAMES_TO_START = 30;

/**
 * The visitor turns the wheel one notch and waits until the page has all but
 * stopped: until it moves less than a pixel from one frame to the next.
 *
 * The smooth scroll glides towards where the wheel has sent it, and a slow
 * frame can cover all that is left of the glide at once. Waiting here keeps
 * what is left to about `step` px, however slow the machine is, so a walk
 * with notches smaller than a stretch of the page cannot jump over the
 * stretch. `wheelUntil` does not wait, and several of its notches can add up.
 *
 * The wait starts when the page gets the notch, not before: the last crawl
 * of the glide before it cannot be taken for this notch, so two notches
 * never add up.
 */
export async function wheelAndGlide(page: Page, step: number) {
  type Gliding = { notchGlided: Promise<void> };
  await page.evaluate((framesToStart) => {
    (window as unknown as Gliding).notchGlided = new Promise<void>(
      (resolve) => {
        const glide = () => {
          const from = window.scrollY;
          let last = from;
          let frames = 0;
          const look = () => {
            const now = window.scrollY;
            frames++;
            const started = now !== from || frames > framesToStart;
            if (started && Math.abs(now - last) < 1) return resolve();
            last = now;
            requestAnimationFrame(look);
          };
          requestAnimationFrame(look);
        };
        window.addEventListener("wheel", glide, { once: true, passive: true });
      },
    );
  }, FRAMES_TO_START);
  await page.mouse.wheel(0, step);
  await page.evaluate(() => (window as unknown as Gliding).notchGlided);
}

/**
 * The visitor scrolls down with quick turns of the wheel until the split
 * view's list has come up into the window.
 */
export async function wheelToProjectList(page: Page, listName?: string) {
  const first = projectLinks(page, listName).first();
  const height = page.viewportSize()?.height ?? 0;
  await wheelUntil(
    page,
    async () => ((await first.boundingBox())?.y ?? Infinity) < height * 0.9,
    { step: 250 },
  );
  await scrollSettled(page);
}

/**
 * The visitor scrolls with the wheel until the start page's preview window
 * shows the project.
 *
 * Quick notches down to the project or past it, then small notches back,
 * each one waiting for the page to stop, if a busy machine glided past it.
 */
export async function wheelToProject(
  page: Page,
  project: Project,
  { gently = false } = {},
) {
  const order = homeProjects().map((home) => home.name);
  const target = order.indexOf(project.name);
  const place = async () => order.indexOf(await previewedProject(page));

  if ((await place()) !== target) {
    await wheelToProjectList(page);
  }
  // The page glides on a little after the wheel stops; `gently` keeps that short.
  await wheelUntil(
    page,
    async () => (await place()) >= target,
    gently ? { step: 30 } : undefined,
  );
  await scrollSettled(page);

  for (let notch = 0; notch < 40 && (await place()) !== target; notch++) {
    await page.mouse.wheel(0, (await place()) > target ? -30 : 30);
    await scrollSettled(page);
  }
}

/** The visitor picks a theme with the switcher in the footer. */
export async function chooseTheme(page: Page, choice: ThemeChoice) {
  const button = page
    .getByRole("contentinfo")
    .getByRole("group", { name: "Tema" })
    .getByRole("button", { name: THEME_BUTTON[choice] });
  await button.click();
  await expect(button).toHaveAttribute("aria-pressed", "true");
}

/**
 * A returning visitor: the theme was chosen on an earlier visit, and the
 * device itself is set to `system`. Call before `page.goto`.
 */
export async function returningVisitor(
  page: Page,
  { chose, system = chose }: { chose: Theme; system?: Theme },
) {
  await page.emulateMedia({ colorScheme: system });
  await page.addInitScript(
    ([key, value]) => {
      try {
        window.localStorage.setItem(key, value);
      } catch {}
    },
    [THEME_STORAGE_KEY, chose] as const,
  );
}

/** The colour behind the page content, as painted right now. */
export async function pageColour(page: Page): Promise<string> {
  return page.evaluate(() => getComputedStyle(document.body).backgroundColor);
}

export async function expectTheme(page: Page, theme: Theme) {
  await expect.poll(() => pageColour(page)).toBe(PAGE_COLOUR[theme]);
}

/** Nothing sticks out sideways and the page cannot be scrolled sideways. */
export async function expectNoSidewaysScroll(page: Page) {
  const result = await page.evaluate(() => {
    const root = document.documentElement;
    window.scrollTo(200, window.scrollY);
    const moved = window.scrollX;
    window.scrollTo(0, window.scrollY);
    return {
      contentWidth: root.scrollWidth,
      windowWidth: root.clientWidth,
      moved,
    };
  });
  expect(
    result.contentWidth,
    "content is wider than the window",
  ).toBeLessThanOrEqual(result.windowWidth);
  expect(result.moved, "the page scrolled sideways").toBe(0);
}

/**
 * Click the way a visitor does: move the pointer to the element and press.
 * Use this for anything inside the sticky menu (or other sticky parts) when
 * the page is scrolled. `locator.click()` first asks the browser to scroll
 * the element into view, which moves the page under a sticky element and
 * makes the smooth scroll start from the wrong place.
 */
export async function pointAndClick(page: Page, target: Locator) {
  const box = await target.boundingBox();
  if (!box) throw new Error("pointAndClick: the element is not on the page");
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
}

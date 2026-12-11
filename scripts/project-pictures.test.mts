import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, readdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";
import type { Project } from "../src/data/projects.ts";
import {
  CHANGE_THRESHOLD,
  FILM_CHANGE_THRESHOLD,
  PIXEL_TOLERANCE,
} from "./picture-difference.mts";
import {
  checkPictures,
  retakePictures,
  type CaptureRecipe,
  type CheckOptions,
  type RetakeOptions,
  type ShotRequest,
} from "./project-pictures.mts";

/**
 * Retaking a project's pictures, with a made-up browser: every shot is a
 * window-sized picture whose top half is red and bottom half blue, so the
 * framing shows in the colours. No site is visited.
 */

const RED = { r: 220, g: 0, b: 0 };
const BLUE = { r: 0, g: 0, b: 220 };

/** A shot of the made-up page: red above the middle, blue below. */
async function redOverBlue({ window }: ShotRequest): Promise<Buffer> {
  const { width, height } = window;
  const half = Math.floor(height / 2);
  const blue = await sharp({
    create: { width, height: height - half, channels: 3, background: BLUE },
  })
    .png()
    .toBuffer();
  return sharp({
    create: { width, height, channels: 3, background: RED },
  })
    .composite([{ input: blue, left: 0, top: half }])
    .png()
    .toBuffer();
}

/** A project with a live site and a main picture, unless told otherwise. */
function project(slug: string, changes: Partial<Project> = {}): Project {
  return {
    slug,
    name: slug,
    tagline: "",
    description: "",
    siteUrl: `https://${slug}.example/`,
    githubUrl: "",
    tags: [],
    madeFor: "customer",
    year: 2026,
    stack: [],
    image: "hero-viewport.png",
    detail: { overview: [] },
    ...changes,
  } as Project;
}

const recipe: CaptureRecipe = {
  window: { width: 400, height: 300 },
  main: { width: 200, height: 150 },
};

type Format = "png" | "jpeg" | "webp";

/**
 * A folder laid out like the site's: today's main picture for each project,
 * in the given real format whatever its file name says, and its previews.
 */
async function siteFolder(pictures: Record<string, [string, Format]>) {
  const root = await mkdtemp(join(tmpdir(), "project-pictures-"));
  await mkdir(join(root, "public", "previews"), { recursive: true });
  for (const [slug, [file, format]] of Object.entries(pictures)) {
    await mkdir(join(root, "public", "projects", slug), { recursive: true });
    const picture = sharp({
      create: { width: 200, height: 150, channels: 3, background: BLUE },
    }).toFormat(format);
    await writeFile(
      join(root, "public", "projects", slug, file),
      await picture.toBuffer(),
    );
  }
  return root;
}

const quiet = { log() {} };

async function retake(options: Partial<RetakeOptions> & { root: string }) {
  return retakePictures({
    projects: [project("kund")],
    recipes: { kund: recipe },
    takeShot: redOverBlue,
    console: quiet,
    ...options,
  });
}

async function describe(path: string) {
  const { format, width, height } = await sharp(path).metadata();
  return { format, width, height };
}

test("a retake writes the main picture and both previews at today's sizes", async () => {
  const root = await siteFolder({ kund: ["hero-viewport.png", "png"] });

  await retake({ root });

  assert.deepEqual(
    await describe(join(root, "public/projects/kund/hero-viewport.png")),
    { format: "png", width: 200, height: 150 },
  );
  assert.deepEqual(await describe(join(root, "public/previews/kund.webp")), {
    format: "webp",
    width: 1280,
    height: 640,
  });
  assert.deepEqual(await describe(join(root, "public/previews/kund-sm.webp")), {
    format: "webp",
    width: 640,
    height: 320,
  });
});

test("a main picture keeps the format it really holds, whatever its name says", async () => {
  const root = await siteFolder({ kund: ["hero-viewport.png", "jpeg"] });

  await retake({ root });

  const main = await describe(
    join(root, "public/projects/kund/hero-viewport.png"),
  );
  assert.equal(main.format, "jpeg");
});

/** The colour at a point of a picture, as [r, g, b]. */
async function colourAt(path: string, x: number, y: number) {
  const { data, info } = await sharp(path)
    .raw()
    .toBuffer({ resolveWithObject: true });
  const at = (y * info.width + x) * info.channels;
  return [...data.subarray(at, at + 3)];
}

function isRed([r, g, b]: number[]) {
  return r > 180 && g < 40 && b < 40;
}

test("the pictures show the top of the page: a wide picture is cut at the bottom", async () => {
  // The window is 400 x 300: red down to row 150, blue below. The main
  // picture (200 x 150) is the whole window at half size: red above row 75.
  // The preview is 2:1, so it holds the window's top 200 rows, red down to
  // 150 of them: the top three quarters of its 640 rows are red.
  const root = await siteFolder({ kund: ["hero-viewport.webp", "webp"] });
  await retake({
    root,
    projects: [project("kund", { image: "hero-viewport.webp" })],
  });

  const main = join(root, "public/projects/kund/hero-viewport.webp");
  assert.equal(isRed(await colourAt(main, 100, 70)), true);
  assert.equal(isRed(await colourAt(main, 100, 80)), false);
  const preview = join(root, "public/previews/kund.webp");
  assert.equal(isRed(await colourAt(preview, 640, 470)), true);
  assert.equal(isRed(await colourAt(preview, 640, 490)), false);
});

test("projects without a live site, ended ones and ones without a recipe are skipped, with the reason", async () => {
  const root = await siteFolder({ kund: ["hero-viewport.png", "png"] });
  const printed: string[] = [];
  const asked: string[] = [];

  const report = await retake({
    root,
    projects: [
      project("kund"),
      project("utan-sida", { siteUrl: "" }),
      project("avslutad", { siteStatus: "ended" }),
      project("borta"),
      project("historisk"),
      project("utan-bild", { image: undefined }),
    ],
    recipes: {
      kund: recipe,
      avslutad: recipe,
      borta: recipe,
      "utan-bild": recipe,
    },
    checkedSites: {
      "https://borta.example/": { status: "ended", detail: "HTTP 410" },
      "https://kund.example/": { status: "unknown", detail: "HTTP 503" },
    },
    takeShot: async (request) => {
      asked.push(request.url);
      return redOverBlue(request);
    },
    console: { log: (line: string) => printed.push(line) },
  });

  assert.deepEqual(report, [
    { slug: "kund", status: "retaken" },
    { slug: "utan-sida", status: "skipped", reason: "no live site" },
    { slug: "avslutad", status: "skipped", reason: "the site has ended" },
    { slug: "borta", status: "skipped", reason: "the site has ended" },
    {
      slug: "historisk",
      status: "skipped",
      reason: "no capture recipe: pictures kept as they are",
    },
    { slug: "utan-bild", status: "skipped", reason: "no main picture" },
  ]);
  assert.deepEqual(asked, ["https://kund.example/"]);
  assert.equal(printed.length, 6);
  assert.match(printed[1], /utan-sida.*no live site/);
});

test("given slugs, only those projects are retaken", async () => {
  const root = await siteFolder({ kund: ["hero-viewport.png", "png"] });

  const report = await retake({
    root,
    projects: [project("kund"), project("annan")],
    recipes: { kund: recipe, annan: recipe },
    slugs: ["kund"],
  });

  assert.deepEqual(report, [{ slug: "kund", status: "retaken" }]);
});

test("a slug that names no project stops the run before any shot", async () => {
  const root = await siteFolder({ kund: ["hero-viewport.png", "png"] });
  let shots = 0;

  await assert.rejects(
    retake({
      root,
      slugs: ["kund", "okand"],
      takeShot: async (request) => {
        shots++;
        return redOverBlue(request);
      },
    }),
    /No project with the slug "okand"/,
  );
  assert.equal(shots, 0);
});

test("the browser is asked for the recipe's page, window, scroll and hidden things", async () => {
  const root = await siteFolder({ kund: ["hero-viewport.png", "png"] });
  const asked: ShotRequest[] = [];

  await retake({
    root,
    projects: [project("kund", { siteUrl: "https://kund.example/sv/" })],
    recipes: {
      kund: {
        ...recipe,
        page: "nyheter/",
        scrollY: 120,
        hide: ["#cookie-banner", ".chat-bubble"],
      },
    },
    takeShot: async (request) => {
      asked.push(request);
      return redOverBlue(request);
    },
  });

  assert.deepEqual(asked, [
    {
      url: "https://kund.example/sv/nyheter/",
      window: { width: 400, height: 300 },
      scale: 1,
      scrollY: 120,
      hide: ["#cookie-banner", ".chat-bubble"],
    },
  ]);
});

test("a sharp screen's shot may give a main picture wider than the window", async () => {
  // A 200 x 150 window on a screen with two pixels per CSS pixel gives a
  // 400 x 300 shot: enough for a 400 x 300 main picture.
  const root = await siteFolder({ kund: ["hero-viewport.png", "png"] });
  const asked: ShotRequest[] = [];

  await retake({
    root,
    recipes: {
      kund: {
        window: { width: 200, height: 150 },
        scale: 2,
        main: { width: 400, height: 300 },
      },
    },
    takeShot: async (request) => {
      asked.push(request);
      return redOverBlue({ ...request, window: { width: 400, height: 300 } });
    },
  });

  assert.equal(asked[0].scale, 2);
  assert.deepEqual(
    await describe(join(root, "public/projects/kund/hero-viewport.png")),
    { format: "png", width: 400, height: 300 },
  );
});

/** Runs with one broken recipe and returns the error, and how many shots were taken. */
async function brokenRecipe(recipes: Record<string, CaptureRecipe>) {
  const root = await siteFolder({ kund: ["hero-viewport.png", "png"] });
  let shots = 0;
  const error = await retake({
    root,
    recipes: { kund: recipe, ...recipes },
    takeShot: async (request) => {
      shots++;
      return redOverBlue(request);
    },
  }).then(
    () => undefined,
    (error: Error) => error,
  );
  return { message: error?.message, shots };
}

test("a recipe that would blow the shot up or stretch it stops the run before any shot", async () => {
  assert.deepEqual(
    await brokenRecipe({
      kund: {
        window: { width: 400, height: 300 },
        main: { width: 800, height: 600 },
      },
    }),
    {
      message:
        'Capture recipe "kund": the main picture (800 x 600) is wider than the window (400 x 300)',
      shots: 0,
    },
  );
  assert.deepEqual(
    await brokenRecipe({
      kund: {
        window: { width: 400, height: 200 },
        main: { width: 400, height: 300 },
      },
    }),
    {
      message:
        'Capture recipe "kund": the main picture (400 x 300) is taller than the window (400 x 200) allows',
      shots: 0,
    },
  );
});

test("a site that does not answer is skipped, its pictures untouched, and the run goes on", async () => {
  const root = await siteFolder({
    kund: ["hero-viewport.png", "png"],
    nere: ["hero-viewport.png", "jpeg"],
  });
  const before = await readFile(
    join(root, "public/projects/nere/hero-viewport.png"),
  );

  const report = await retake({
    root,
    projects: [project("nere"), project("kund")],
    recipes: { nere: recipe, kund: recipe },
    takeShot: async (request) => {
      if (request.url.includes("nere")) {
        throw new Error("net::ERR_NAME_NOT_RESOLVED");
      }
      return redOverBlue(request);
    },
  });

  assert.deepEqual(report, [
    {
      slug: "nere",
      status: "skipped",
      reason: "the site could not be shot (net::ERR_NAME_NOT_RESOLVED)",
    },
    { slug: "kund", status: "retaken" },
  ]);
  assert.deepEqual(
    await readFile(join(root, "public/projects/nere/hero-viewport.png")),
    before,
  );
});

test("a recipe for a slug that names no project stops the run", async () => {
  assert.deepEqual(await brokenRecipe({ kudn: recipe }), {
    message: 'Capture recipe "kudn": no project has this slug',
    shots: 0,
  });
});

// The picture check: the same shots, compared with today's main pictures
// and never written.

/** A shot of a page that is blue all over, like today's made-up pictures. */
async function allBlue({ window }: ShotRequest): Promise<Buffer> {
  return sharp({ create: { ...window, channels: 3, background: BLUE } })
    .png()
    .toBuffer();
}

/** Every file under public/, with its content. */
async function publicFiles(root: string) {
  const files: Record<string, string> = {};
  for (const entry of await readdir(join(root, "public"), {
    recursive: true,
    withFileTypes: true,
  })) {
    if (!entry.isFile()) continue;
    const path = join(entry.parentPath, entry.name);
    files[path] = (await readFile(path)).toString("base64");
  }
  return files;
}

async function check(options: Partial<CheckOptions> & { root: string }) {
  return checkPictures({
    projects: [project("kund")],
    recipes: { kund: recipe },
    takeShot: redOverBlue,
    console: quiet,
    ...options,
  });
}

test("the check writes nothing in public/", async () => {
  const root = await siteFolder({ kund: ["hero-viewport.png", "png"] });
  const before = await publicFiles(root);

  await check({ root });

  assert.deepEqual(await publicFiles(root), before);
});

test("the check reports each project's share of changed pixels against the threshold", async () => {
  // Today's main pictures are blue all over. The red-over-blue site has
  // changed the top half of the main picture; the all-blue one nothing.
  const root = await siteFolder({
    ny: ["hero-viewport.png", "png"],
    samma: ["hero-viewport.webp", "webp"],
  });

  const report = await check({
    root,
    projects: [
      project("ny"),
      project("samma", { image: "hero-viewport.webp" }),
    ],
    recipes: { ny: recipe, samma: recipe },
    takeShot: (request) =>
      request.url.includes("samma") ? allBlue(request) : redOverBlue(request),
  });

  assert.equal(report.threshold, CHANGE_THRESHOLD);
  assert.equal(report.tolerance, PIXEL_TOLERANCE);
  assert.ok(!Number.isNaN(Date.parse(report.checkedAt)));
  assert.deepEqual(report.projects, [
    {
      slug: "ny",
      status: "changed",
      picture: "public/projects/ny/hero-viewport.png",
      changedShare: 0.5,
      threshold: CHANGE_THRESHOLD,
    },
    {
      slug: "samma",
      status: "unchanged",
      picture: "public/projects/samma/hero-viewport.webp",
      changedShare: 0,
      threshold: CHANGE_THRESHOLD,
    },
  ]);
});

test("the check skips what a retake skips, and tells failures apart from skips", async () => {
  const root = await siteFolder({ nere: ["hero-viewport.png", "png"] });

  const report = await check({
    root,
    projects: [
      project("utan-sida", { siteUrl: "" }),
      project("historisk"),
      project("nere"),
      project("utan-fil"),
    ],
    recipes: { nere: recipe, "utan-fil": recipe },
    takeShot: async (request) => {
      if (request.url.includes("nere")) {
        throw new Error("net::ERR_NAME_NOT_RESOLVED");
      }
      return redOverBlue(request);
    },
  });

  assert.deepEqual(report.projects, [
    { slug: "utan-sida", status: "skipped", reason: "no live site" },
    {
      slug: "historisk",
      status: "skipped",
      reason: "no capture recipe: pictures kept as they are",
    },
    {
      slug: "nere",
      status: "failed",
      reason: "the site could not be shot (net::ERR_NAME_NOT_RESOLVED)",
    },
    {
      slug: "utan-fil",
      status: "failed",
      reason:
        "today's main picture could not be read (public/projects/utan-fil/hero-viewport.png)",
    },
  ]);
});

test("the check prints one line a project, with the share in per cent", async () => {
  const root = await siteFolder({
    ny: ["hero-viewport.png", "png"],
    samma: ["hero-viewport.png", "png"],
  });
  const printed: string[] = [];

  await check({
    root,
    projects: [
      project("ny"),
      project("samma"),
      project("utan-sida", { siteUrl: "" }),
    ],
    recipes: { ny: recipe, samma: recipe },
    takeShot: (request) =>
      request.url.includes("samma") ? allBlue(request) : redOverBlue(request),
    console: { log: (line: string) => printed.push(line) },
  });

  const threshold = `threshold ${(CHANGE_THRESHOLD * 100).toFixed(1)} %`;
  assert.deepEqual(printed, [
    `changed    ny  (50.0 % of the main picture, 50.0 % on a second shot, ${threshold})`,
    `unchanged  samma  (0.0 % of the main picture, ${threshold})`,
    "skipped    utan-sida  (no live site)",
  ]);
});

// A change counts only when a second shot shows it too: a start page that
// moves on its own (stadkoll once gave 19.7 % and then 0 %) is not a change.

test("a change that a second shot does not show again counts as unchanged", async () => {
  const root = await siteFolder({ ny: ["hero-viewport.png", "png"] });
  const shots = [redOverBlue, allBlue];
  let taken = 0;
  const printed: string[] = [];

  const report = await check({
    root,
    projects: [project("ny")],
    recipes: { ny: recipe },
    takeShot: (request) => shots[taken++](request),
    console: { log: (line: string) => printed.push(line) },
  });

  assert.equal(taken, 2);
  assert.deepEqual(report.projects, [
    {
      slug: "ny",
      status: "unchanged",
      picture: "public/projects/ny/hero-viewport.png",
      changedShare: 0,
      threshold: CHANGE_THRESHOLD,
    },
  ]);
  assert.match(printed[0], /50\.0 % of the main picture, 0\.0 % on a second shot/);
});

test("an unchanged site is shot once; a changed one twice", async () => {
  const root = await siteFolder({
    ny: ["hero-viewport.png", "png"],
    samma: ["hero-viewport.png", "png"],
  });
  const asked: string[] = [];

  const report = await check({
    root,
    projects: [project("ny"), project("samma")],
    recipes: { ny: recipe, samma: recipe },
    takeShot: (request) => {
      asked.push(request.url);
      return request.url.includes("samma")
        ? allBlue(request)
        : redOverBlue(request);
    },
  });

  assert.deepEqual(asked, [
    "https://ny.example/",
    "https://ny.example/",
    "https://samma.example/",
  ]);
  assert.deepEqual(
    report.projects.map((checked) => checked.status),
    ["changed", "unchanged"],
  );
});

test("a site that cannot be shot a second time has failed", async () => {
  const root = await siteFolder({ ny: ["hero-viewport.png", "png"] });
  let taken = 0;

  const report = await check({
    root,
    projects: [project("ny")],
    recipes: { ny: recipe },
    takeShot: async (request) => {
      if (taken++ === 1) throw new Error("net::ERR_CONNECTION_RESET");
      return redOverBlue(request);
    },
  });

  assert.deepEqual(report.projects, [
    {
      slug: "ny",
      status: "failed",
      reason:
        "the second shot, to confirm the change, could not be taken (net::ERR_CONNECTION_RESET)",
    },
  ]);
});

// The walkthrough films: the check also shoots the start page of each
// project with a film, as the film's first frame shows it (1280 x 800, at
// the top), and compares the shot with the film's still picture.

/** A folder with a still picture, blue all over, for each film. */
async function filmFolder(films: string[]) {
  const root = await siteFolder({});
  await mkdir(join(root, "public", "walkthroughs"), { recursive: true });
  for (const slug of films) {
    const still = sharp({
      create: { width: 1280, height: 800, channels: 3, background: BLUE },
    }).webp();
    await writeFile(
      join(root, "public", "walkthroughs", `${slug}.webp`),
      await still.toBuffer(),
    );
  }
  return root;
}

const START_PAGE: ShotRequest = {
  url: "https://film.example/",
  window: { width: 1280, height: 800 },
  scale: 1,
  scrollY: 0,
  hide: [],
};

test("a film whose start page has changed on two shots is reported changed, against the film threshold", async () => {
  const root = await filmFolder(["film"]);
  const asked: ShotRequest[] = [];

  const report = await check({
    root,
    projects: [project("film", { image: undefined })],
    recipes: {},
    films: ["film"],
    takeShot: (request) => {
      asked.push(request);
      return redOverBlue(request);
    },
  });

  assert.equal(report.filmThreshold, FILM_CHANGE_THRESHOLD);
  assert.deepEqual(report.films, [
    {
      slug: "film",
      status: "changed",
      still: "public/walkthroughs/film.webp",
      changedShare: 0.5,
      threshold: FILM_CHANGE_THRESHOLD,
    },
  ]);
  assert.deepEqual(asked, [START_PAGE, START_PAGE]);
});

test("a film whose start page looks as in its still is shot once and reported unchanged", async () => {
  const root = await filmFolder(["film"]);
  let taken = 0;

  const report = await check({
    root,
    projects: [project("film")],
    recipes: {},
    films: ["film"],
    takeShot: (request) => {
      taken++;
      return allBlue(request);
    },
  });

  assert.equal(taken, 1);
  assert.deepEqual(report.films, [
    {
      slug: "film",
      status: "unchanged",
      still: "public/walkthroughs/film.webp",
      changedShare: 0,
      threshold: FILM_CHANGE_THRESHOLD,
    },
  ]);
});

test("films without a project in the list, a live site or a still picture are skipped or failed, with the reason", async () => {
  const root = await filmFolder(["borta", "utan-sida", "slut", "nere"]);

  const report = await check({
    root,
    projects: [
      project("utan-sida", { siteUrl: "" }),
      project("slut", { siteStatus: "ended" }),
      project("nere"),
      project("utan-stillbild"),
    ],
    recipes: {},
    films: ["borta", "utan-sida", "slut", "nere", "utan-stillbild"],
    takeShot: async (request) => {
      if (request.url.includes("nere")) {
        throw new Error("net::ERR_NAME_NOT_RESOLVED");
      }
      return redOverBlue(request);
    },
  });

  assert.deepEqual(report.films, [
    {
      slug: "borta",
      status: "skipped",
      reason: "its project is not in the project list",
    },
    { slug: "utan-sida", status: "skipped", reason: "no live site" },
    { slug: "slut", status: "skipped", reason: "the site has ended" },
    {
      slug: "nere",
      status: "failed",
      reason: "the site could not be shot (net::ERR_NAME_NOT_RESOLVED)",
    },
    {
      slug: "utan-stillbild",
      status: "failed",
      reason:
        "the film's still picture could not be read (public/walkthroughs/utan-stillbild.webp)",
    },
  ]);
});

test("a film change that a second shot does not show again counts as unchanged", async () => {
  const root = await filmFolder(["film"]);
  const shots = [redOverBlue, allBlue];
  let taken = 0;
  const printed: string[] = [];

  const report = await check({
    root,
    projects: [project("film", { image: undefined })],
    recipes: {},
    films: ["film"],
    takeShot: (request) => shots[taken++](request),
    console: { log: (line: string) => printed.push(line) },
  });

  assert.equal(report.films[0].status, "unchanged");
  const threshold = `film threshold ${(FILM_CHANGE_THRESHOLD * 100).toFixed(1)} %`;
  assert.deepEqual(printed, [
    "skipped    film  (no main picture)",
    `unchanged  film (film)  (50.0 % of the still picture, 0.0 % on a second shot, ${threshold})`,
  ]);
});

test("given slugs, only those projects' films are checked", async () => {
  const root = await filmFolder(["en", "annan"]);

  const report = await check({
    root,
    projects: [project("en"), project("annan")],
    recipes: {},
    films: ["en", "annan"],
    slugs: ["annan"],
    takeShot: allBlue,
  });

  assert.deepEqual(
    report.films.map((film) => film.slug),
    ["annan"],
  );
});

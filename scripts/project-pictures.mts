// Retakes a project's pictures from its live site: the main picture and the
// two previews. Or, as the picture check, takes the same shots, compares
// each new main picture with today's and writes nothing.
// scripts/refresh-pictures.mts runs both from the command line; the capture
// recipes live in scripts/capture-recipes.mts.
//
// It reaches the sites only through `takeShot`: a real browser from the
// command line, a made-up page in the tests.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import sharp from "sharp";
import type { Project } from "../src/data/projects.ts";
import type { CheckedSite } from "../src/lib/site-check.ts";
import type {
  CheckedFilm,
  CheckedProject,
  PictureCheckReport,
} from "./picture-check-report.mts";
import {
  CHANGE_THRESHOLD,
  FILM_CHANGE_THRESHOLD,
  PIXEL_TOLERANCE,
  changedShare,
} from "./picture-difference.mts";

/** A size in pixels. */
export type Size = { width: number; height: number };

/**
 * How one project's pictures are taken. The shot is the top of the page
 * (or `scrollY` pixels further down) in a browser window of `window`, at
 * `scale` device pixels per CSS pixel.
 */
export type CaptureRecipe = {
  /** The page to shoot, relative to `siteUrl`. Defaults to the start page */
  page?: string;
  /** The browser window, in CSS pixels */
  window: Size;
  /** Device pixels per CSS pixel, as on a sharp screen. Defaults to 1 */
  scale?: number;
  /** How far down the page the shot starts, in CSS pixels */
  scrollY?: number;
  /**
   * Today's size of the main picture. The shot is scaled to its width and
   * cut at the bottom to its height; never blown up, never stretched.
   */
  main: Size;
  /** What to hide before the shot: cookie banners, chat bubbles … (CSS) */
  hide?: string[];
};

/** What the browser is asked for: one shot of one page. */
export type ShotRequest = {
  url: string;
  window: Size;
  scale: number;
  scrollY: number;
  hide: string[];
};

export type RetakeOptions = {
  projects: readonly Project[];
  /** The capture recipes, by slug */
  recipes: Readonly<Record<string, CaptureRecipe>>;
  /** Only these projects; all of them when empty or left out */
  slugs?: readonly string[];
  /** The link check's answers (site-check.json), when there are any */
  checkedSites?: Readonly<Record<string, CheckedSite>>;
  /** The folder that holds `public/` */
  root: string;
  /** Takes one shot and returns it as an image file (PNG) */
  takeShot: (request: ShotRequest) => Promise<Buffer>;
  /** Where the results are printed; defaults to the real console */
  console?: Pick<Console, "log">;
};

export type CheckOptions = RetakeOptions & {
  /**
   * The projects with a walkthrough film, by slug (the keys of
   * src/data/walkthroughs.json). Given slugs narrow these down too
   */
  films?: readonly string[];
};

/** The size of the large preview; the small one is half of it. */
const PREVIEW: Size = { width: 1280, height: 640 };
const SMALL_PREVIEW: Size = { width: 640, height: 320 };

/**
 * Where a project's pictures live. src/lib/project-files.ts reads the same
 * files for the site.
 */
function pictureFiles(root: string, slug: string, image: string) {
  return {
    main: join(root, "public", "projects", slug, image),
    preview: join(root, "public", "previews", `${slug}.webp`),
    smallPreview: join(root, "public", "previews", `${slug}-sm.webp`),
  };
}

/** What happened to one project's pictures. */
export type RetakeResult =
  | { slug: string; status: "retaken" }
  | { slug: string; status: "skipped"; reason: string };

/**
 * Retakes the pictures of the projects asked for, writes them over today's
 * and returns (and prints) what it did with each project. A project that
 * cannot be retaken is skipped with the reason. A slug that names no project
 * stops the run before anything is taken.
 */
export async function retakePictures(
  options: RetakeOptions,
): Promise<RetakeResult[]> {
  const { root, console = globalThis.console } = options;
  const results: RetakeResult[] = [];

  for await (const taken of shootEach(options)) {
    if (taken.status !== "shot") {
      // A retake has nothing to say about a site that could not be shot
      // but that it kept its pictures.
      const { slug, reason } = taken;
      results.push({ slug, status: "skipped", reason });
      console.log(`skipped  ${slug}  (${reason})`);
      continue;
    }

    const { project, recipe, shot } = taken;
    const files = pictureFiles(root, project.slug, project.image!);
    const format = await realFormat(files.main);
    const pictures = await picturesFromShot(shot, recipe.main, format);
    await write(files.main, pictures.main);
    await write(files.preview, pictures.preview);
    await write(files.smallPreview, pictures.smallPreview);
    results.push({ slug: project.slug, status: "retaken" });
    console.log(
      `retaken  ${project.slug}  (main picture ${recipe.main.width} x ${recipe.main.height} ${format}, previews 1280 x 640 and 640 x 320)`,
    );
  }
  return results;
}

/**
 * The picture check: takes the same shots as a retake, but writes nothing.
 * Each new main picture, encoded as a retake would write it, is compared
 * with today's; the report gives each project's share of changed pixels and
 * whether it reaches `CHANGE_THRESHOLD`, and one line a project is printed.
 * The previews are cut from the same shot, so they follow the main picture.
 *
 * A change counts only when a second shot, taken right after, reaches the
 * threshold too: some start pages move on their own (stadkoll once gave
 * 19.7 % and then 0 %). The report then gives the lower of the two shares.
 *
 * Then each walkthrough film in `films`: its still picture (the film's
 * first frame) is compared with a shot of the project's start page, taken
 * as the film was, against `FILM_CHANGE_THRESHOLD`, with the same second
 * shot. Nothing is recorded; a changed film is only reported.
 */
export async function checkPictures(
  options: CheckOptions,
): Promise<PictureCheckReport> {
  const { root, console = globalThis.console } = options;
  const checkedAt = new Date().toISOString();
  const checked: CheckedProject[] = [];
  const threshold = `threshold ${percent(CHANGE_THRESHOLD)}`;
  const print = (status: string, slug: string, detail: string) =>
    console.log(`${status.padEnd(11)}${slug}  (${detail})`);

  for await (const taken of shootEach(options)) {
    if (taken.status !== "shot") {
      checked.push(taken);
      print(taken.status, taken.slug, taken.reason);
      continue;
    }

    const { project, recipe, request, shot } = taken;
    const picture =`public/projects/${project.slug}/${project.image}`;
    let today: Buffer;
    try {
      today = await readFile(
        pictureFiles(root, project.slug, project.image!).main,
      );
    } catch {
      const reason = `today's main picture could not be read (${picture})`;
      checked.push({ slug: project.slug, status: "failed", reason });
      print("failed", project.slug, reason);
      continue;
    }

    const format = (await sharp(today).metadata()).format;
    const compared = await compareTwice(
      shot,
      async (shot) => {
        const { main } = await picturesFromShot(shot, recipe.main, format);
        return round(await changedShare(today, main));
      },
      () => options.takeShot(request),
      CHANGE_THRESHOLD,
    );
    if (compared.status === "failed") {
      checked.push({ slug: project.slug, status: "failed", reason: compared.reason });
      print("failed", project.slug, compared.reason);
      continue;
    }
    const { status, share } = compared;
    checked.push({
      slug: project.slug,
      status,
      picture,
      changedShare: share,
      threshold: CHANGE_THRESHOLD,
    });
    print(
      status,
      project.slug,
      `${shares(compared, "the main picture")}, ${threshold}`,
    );
  }

  const films: CheckedFilm[] = [];
  const filmThreshold = `film threshold ${percent(FILM_CHANGE_THRESHOLD)}`;
  for (const slug of chooseFilms(options.films ?? [], options.slugs ?? [])) {
    const { film, compared } = await checkFilm(slug, options);
    films.push(film);
    print(
      film.status,
      `${slug} (film)`,
      "reason" in film
        ? film.reason
        : `${shares(compared!, "the still picture")}, ${filmThreshold}`,
    );
  }

  return {
    checkedAt,
    threshold: CHANGE_THRESHOLD,
    filmThreshold: FILM_CHANGE_THRESHOLD,
    tolerance: PIXEL_TOLERANCE,
    projects: checked,
    films,
  };
}

/** "50.0 % of the main picture, 50.0 % on a second shot" */
function shares({ first, second }: Compared, of: string) {
  const again = second === undefined ? "" : `, ${percent(second)} on a second shot`;
  return `${percent(first)} of ${of}${again}`;
}

/** The films to check: all, or those the slugs name. */
function chooseFilms(films: readonly string[], slugs: readonly string[]) {
  return slugs.length === 0
    ? films
    : films.filter((film) => slugs.includes(film));
}

/**
 * The film's start page, as its first frame shows it: the project's
 * `siteUrl` in a 1280 x 800 window, at the top. scripts/record-walkthrough.mjs
 * records the film the same way.
 */
const FILM_WINDOW: Size = { width: 1280, height: 800 };

/**
 * Checks one film: its still picture against a shot of its start page.
 * `compared` is there when the film was compared, for the printed line.
 */
async function checkFilm(
  slug: string,
  { projects, checkedSites = {}, root, takeShot }: CheckOptions,
): Promise<{ film: CheckedFilm; compared?: Compared }> {
  const project = projects.find((candidate) => candidate.slug === slug);
  const not = (status: "skipped" | "failed", reason: string) => ({
    film: { slug, status, reason },
  });
  if (!project) return not("skipped", "its project is not in the project list");
  if (!project.siteUrl) return not("skipped", "no live site");
  if (
    project.siteStatus === "ended" ||
    checkedSites[project.siteUrl]?.status === "ended"
  ) {
    return not("skipped", "the site has ended");
  }

  // src/lib/project-files.ts reads the same file for the site.
  const still = `public/walkthroughs/${slug}.webp`;
  let today: Buffer;
  try {
    today = await readFile(join(root, still));
  } catch {
    return not(
      "failed",
      `the film's still picture could not be read (${still})`,
    );
  }

  const request: ShotRequest = {
    url: project.siteUrl,
    window: FILM_WINDOW,
    scale: 1,
    scrollY: 0,
    hide: [],
  };
  let shot: Buffer;
  try {
    shot = await takeShot(request);
  } catch (error) {
    return not("failed", `the site could not be shot (${whyItFailed(error)})`);
  }
  const compared = await compareTwice(
    shot,
    async (shot) => round(await changedShare(today, shot)),
    () => takeShot(request),
    FILM_CHANGE_THRESHOLD,
  );
  if (compared.status === "failed") return not("failed", compared.reason);
  return {
    film: {
      slug,
      status: compared.status,
      still,
      changedShare: compared.share,
      threshold: FILM_CHANGE_THRESHOLD,
    },
    compared,
  };
}

/** A comparison of one or two shots with today's picture. */
type Compared = {
  status: "changed" | "unchanged";
  /** The share that counts: the lower one when there were two shots */
  share: number;
  first: number;
  /** Only when the first shot reached the threshold */
  second?: number;
};

/**
 * Compares a shot; when it reaches the threshold, takes a second shot and
 * compares that too. A change counts only when both reach it, and the
 * share is the lower of the two.
 */
async function compareTwice(
  shot: Buffer,
  shareOf: (shot: Buffer) => Promise<number>,
  shootAgain: () => Promise<Buffer>,
  threshold: number,
): Promise<Compared | { status: "failed"; reason: string }> {
  const first = await shareOf(shot);
  if (first < threshold) {
    return { status: "unchanged", share: first, first };
  }
  let second: number;
  try {
    second = await shareOf(await shootAgain());
  } catch (error) {
    return {
      status: "failed",
      reason: `the second shot, to confirm the change, could not be taken (${whyItFailed(error)})`,
    };
  }
  const share = Math.min(first, second);
  return {
    status: share >= threshold ? "changed" : "unchanged",
    share,
    first,
    second,
  };
}

/** A share (0 to 1) in per cent, with one decimal: "12.5 %". */
function percent(share: number) {
  return `${(share * 100).toFixed(1)} %`;
}

/** Four decimals are plenty for a share, and keep the report readable. */
function round(share: number) {
  return Math.round(share * 10_000) / 10_000;
}

/** One project's turn in a run: its shot, or why there is none. */
type Taken =
  | {
      status: "shot";
      project: Project;
      recipe: CaptureRecipe;
      /** What the browser was asked for, to take the same shot again */
      request: ShotRequest;
      shot: Buffer;
    }
  | { status: "skipped" | "failed"; slug: string; reason: string };

/**
 * Shoots each project asked for, in the data's order. A project that is not
 * to be shot is "skipped" with the reason; one whose site could not be shot
 * is "failed", and the run goes on. A broken recipe or a slug that names no
 * project stops the run before any shot.
 */
async function* shootEach({
  projects,
  recipes,
  slugs = [],
  checkedSites = {},
  takeShot,
}: RetakeOptions): AsyncGenerator<Taken> {
  checkRecipes(recipes, projects);
  for (const project of chooseProjects(projects, slugs)) {
    const recipe = recipes[project.slug];
    const reason = reasonToSkip(project, recipe, checkedSites);
    if (reason) {
      yield { status: "skipped", slug: project.slug, reason };
      continue;
    }

    const request: ShotRequest = {
      url: new URL(recipe.page ?? "", project.siteUrl).href,
      window: recipe.window,
      scale: recipe.scale ?? 1,
      scrollY: recipe.scrollY ?? 0,
      hide: recipe.hide ?? [],
    };
    let shot: Buffer;
    try {
      shot = await takeShot(request);
    } catch (error) {
      // One site that is down must not stop the others.
      const reason = `the site could not be shot (${whyItFailed(error)})`;
      yield { status: "failed", slug: project.slug, reason };
      continue;
    }
    yield { status: "shot", project, recipe, request, shot };
  }
}

/**
 * Stops on a recipe that could not give today's picture: one for a slug no
 * project has, or one whose main picture would have to be blown up or
 * stretched out of the shot.
 */
function checkRecipes(
  recipes: Readonly<Record<string, CaptureRecipe>>,
  projects: readonly Project[],
) {
  for (const [slug, { window, scale = 1, main }] of Object.entries(recipes)) {
    const broken = (problem: string) =>
      new Error(`Capture recipe "${slug}": ${problem}`);
    if (!projects.some((project) => project.slug === slug)) {
      throw broken("no project has this slug");
    }
    const sizes = `the main picture (${main.width} x ${main.height})`;
    const windowSize = `the window (${window.width} x ${window.height}${scale === 1 ? "" : ` at scale ${scale}`})`;
    // The shot has the window's size times the scale, rounded down.
    const shot = {
      width: Math.floor(window.width * scale),
      height: Math.floor(window.height * scale),
    };
    if (main.width > shot.width) {
      throw broken(`${sizes} is wider than ${windowSize}`);
    }
    // Scaled to the main picture's width, the shot must still be as tall.
    if (main.height * shot.width > shot.height * main.width) {
      throw broken(`${sizes} is taller than ${windowSize} allows`);
    }
  }
}

/** Playwright's errors go on with a long call log; the first line says it. */
function whyItFailed(error: unknown) {
  if (!(error instanceof Error)) return String(error);
  return error.message.split("\n")[0].replace(/^page\.\w+: /, "");
}

/** The projects the slugs name, in the data's order; all when none given. */
function chooseProjects(
  projects: readonly Project[],
  slugs: readonly string[],
) {
  for (const slug of slugs) {
    if (!projects.some((project) => project.slug === slug)) {
      throw new Error(`No project with the slug "${slug}"`);
    }
  }
  if (slugs.length === 0) return projects;
  return projects.filter((project) => slugs.includes(project.slug));
}

/**
 * Why a project's pictures cannot be retaken, or undefined when they can.
 * Ended follows the site's own rule (src/lib/projects.ts): `siteStatus`
 * first, then the link check.
 */
function reasonToSkip(
  project: Project,
  recipe: CaptureRecipe | undefined,
  checkedSites: Readonly<Record<string, CheckedSite>>,
): string | undefined {
  if (!project.siteUrl) return "no live site";
  if (
    project.siteStatus === "ended" ||
    checkedSites[project.siteUrl]?.status === "ended"
  ) {
    return "the site has ended";
  }
  if (!project.image) return "no main picture";
  if (!recipe) return "no capture recipe: pictures kept as they are";
  return undefined;
}

/**
 * The format the file really holds, whatever its name says: several
 * `.png` main pictures hold JPEG data, and they keep it.
 */
async function realFormat(file: string): Promise<keyof sharp.FormatEnum> {
  const { format } = await sharp(await readFile(file)).metadata();
  return format;
}

/**
 * The three pictures one shot gives, encoded as files: the main picture in
 * its own format, and the previews as WebP. The small preview is the large
 * one at half size, made before the large one is compressed.
 */
async function picturesFromShot(
  shot: Buffer,
  main: Size,
  format: keyof sharp.FormatEnum,
) {
  const preview = await cutTop(shot, PREVIEW).png().toBuffer();
  return {
    main: await cutTop(shot, main).toFormat(format).toBuffer(),
    preview: await sharp(preview).webp().toBuffer(),
    smallPreview: await sharp(preview).resize(SMALL_PREVIEW).webp().toBuffer(),
  };
}

/** Scales the shot to the size's width and cuts it at the bottom. */
function cutTop(shot: Buffer, size: Size) {
  return sharp(shot).resize({ ...size, fit: "cover", position: "top" });
}

async function write(file: string, data: Buffer) {
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, data);
}

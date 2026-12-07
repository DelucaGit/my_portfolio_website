// Retakes a project's pictures from its live site: the main picture and the
// two previews. scripts/refresh-pictures.mts runs it from the command line;
// the capture recipes live in scripts/capture-recipes.mts.
//
// It reaches the sites only through `takeShot`: a real browser from the
// command line, a made-up page in the tests.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import sharp from "sharp";
import type { Project } from "../src/data/projects.ts";
import type { CheckedSite } from "../src/lib/site-check.ts";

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
export async function retakePictures({
  projects,
  recipes,
  slugs = [],
  checkedSites = {},
  root,
  takeShot,
  console = globalThis.console,
}: RetakeOptions): Promise<RetakeResult[]> {
  checkRecipes(recipes, projects);
  const chosen = chooseProjects(projects, slugs);
  const results: RetakeResult[] = [];

  for (const project of chosen) {
    const recipe = recipes[project.slug];
    const reason = reasonToSkip(project, recipe, checkedSites);
    if (reason) {
      results.push({ slug: project.slug, status: "skipped", reason });
      console.log(`skipped  ${project.slug}  (${reason})`);
      continue;
    }

    const files = pictureFiles(root, project.slug, project.image!);
    let shot: Buffer;
    try {
      shot = await takeShot({
        url: new URL(recipe.page ?? "", project.siteUrl).href,
        window: recipe.window,
        scale: recipe.scale ?? 1,
        scrollY: recipe.scrollY ?? 0,
        hide: recipe.hide ?? [],
      });
    } catch (error) {
      // One site that is down must not stop the others.
      const why = error instanceof Error ? firstLine(error.message) : error;
      const reason = `the site could not be shot (${why})`;
      results.push({ slug: project.slug, status: "skipped", reason });
      console.log(`skipped  ${project.slug}  (${reason})`);
      continue;
    }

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
function firstLine(message: string) {
  return message.split("\n")[0].replace(/^page\.\w+: /, "");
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

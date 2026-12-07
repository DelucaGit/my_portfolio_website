// Retakes projects' pictures from their live sites, from the command line.
//
//   npm run refresh:pictures                 every project with a live site
//   npm run refresh:pictures -- <slug> ...   only these projects
//
// It writes over each project's main picture and its two previews in
// public/, with the same names, sizes and formats. Look at them with
// `git diff` before you commit; `git checkout -- public` takes them back.
// The recipes are in scripts/capture-recipes.mts; how a retake works is told
// in scripts/project-pictures.mts.
//
// Needs Playwright's Chromium (npx playwright install chromium) and Node
// 22.18 or newer (it imports TypeScript files directly).
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { projects } from "../src/data/projects.ts";
import type { SiteCheckResult } from "../src/lib/site-check.ts";
import { openShotBrowser } from "./browser-shots.mts";
import { CAPTURE_RECIPES } from "./capture-recipes.mts";
import { retakePictures } from "./project-pictures.mts";

const ROOT = resolve(import.meta.dirname, "..");

/**
 * The link check's answers, when `npm run check:sites` has left them in
 * the folder: a site it found ended is skipped, as the site itself does.
 */
async function checkedSites(): Promise<SiteCheckResult["sites"]> {
  try {
    const file = await readFile(resolve(ROOT, "site-check.json"), "utf8");
    return (JSON.parse(file) as SiteCheckResult).sites;
  } catch {
    return {};
  }
}

const browser = await openShotBrowser();
try {
  const results = await retakePictures({
    projects,
    recipes: CAPTURE_RECIPES,
    slugs: process.argv.slice(2),
    checkedSites: await checkedSites(),
    root: ROOT,
    takeShot: browser.takeShot,
  });
  const retaken = results.filter((result) => result.status === "retaken");
  console.log(
    `${retaken.length} of ${results.length} projects retaken. Look at them with git diff before you commit.`,
  );
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  console.error(
    "The run stopped. git diff shows any picture it wrote before that.",
  );
  process.exitCode = 1;
} finally {
  await browser.close();
}

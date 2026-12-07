// Retakes projects' pictures from their live sites, from the command line,
// or checks which of them have changed.
//
//   npm run refresh:pictures                 every project with a live site
//   npm run refresh:pictures -- <slug> ...   only these projects
//   npm run refresh:pictures -- --check [<slug> ...]
//                                            the picture check: writes nothing
//                                            in public/, only the report
//   npm run refresh:pictures -- --check --report <file>
//                                            the report somewhere else
//
// A retake writes over each project's main picture and its two previews in
// public/, with the same names, sizes and formats. Look at them with
// `git diff` before you commit; `git checkout -- public` takes them back.
//
// The check takes the same shots, compares each new main picture with
// today's and prints one line a project. It also shoots the start page of
// each project with a walkthrough film and compares it with the film's
// still picture; it never records a film. It writes the report (its shape is
// in scripts/picture-check-report.mts) to picture-check.json, which git
// ignores. It ends with exit code 0 whatever it finds: whoever reads the
// report decides.
//
// The recipes are in scripts/capture-recipes.mts; how a retake and the check
// work is told in scripts/project-pictures.mts.
//
// Needs Playwright's Chromium (npx playwright install chromium) and Node
// 22.18 or newer (it imports TypeScript files directly).
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { parseArgs } from "node:util";
import { projects } from "../src/data/projects.ts";
import type { SiteCheckResult } from "../src/lib/site-check.ts";
import { openShotBrowser } from "./browser-shots.mts";
import { CAPTURE_RECIPES } from "./capture-recipes.mts";
import { checkPictures, retakePictures } from "./project-pictures.mts";

const ROOT = resolve(import.meta.dirname, "..");

const { values: flags, positionals: slugs } = parseArgs({
  allowPositionals: true,
  options: {
    check: { type: "boolean", default: false },
    report: { type: "string", default: "picture-check.json" },
  },
});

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

/**
 * The projects with a walkthrough film: the slugs in
 * src/data/walkthroughs.json, which the recording writes.
 */
async function films(): Promise<string[]> {
  const file = await readFile(
    resolve(ROOT, "src/data/walkthroughs.json"),
    "utf8",
  );
  return Object.keys(JSON.parse(file));
}

const browser = await openShotBrowser();
try {
  const options = {
    projects,
    recipes: CAPTURE_RECIPES,
    slugs,
    checkedSites: await checkedSites(),
    root: ROOT,
    takeShot: browser.takeShot,
  };
  if (flags.check) {
    const report = await checkPictures({ ...options, films: await films() });
    const file = resolve(flags.report);
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, `${JSON.stringify(report, null, 2)}\n`);
    const changed = (
      checked: { slug: string; status: string }[],
      what: string,
    ) => {
      const slugs = checked.flatMap((each) =>
        each.status === "changed" ? [each.slug] : [],
      );
      return `${slugs.length} of ${checked.length} ${what}${slugs.length ? ` (${slugs.join(", ")})` : ""}`;
    };
    console.log(
      `Changed: ${changed(report.projects, "projects")}, ${changed(report.films, "walkthrough films")}. Report: ${file}`,
    );
  } else {
    const results = await retakePictures(options);
    const retaken = results.filter((result) => result.status === "retaken");
    console.log(
      `${retaken.length} of ${results.length} projects retaken. Look at them with git diff before you commit.`,
    );
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  console.error(
    flags.check
      ? "The check stopped. It wrote nothing in public/."
      : "The run stopped. git diff shows any picture it wrote before that.",
  );
  process.exitCode = 1;
} finally {
  await browser.close();
}

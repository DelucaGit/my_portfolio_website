// @ts-check
// The link check from the command line. What counts as ended, and why the
// check never fails, is told in scripts/link-check.mts.
//
//   npm run check:sites
//   node scripts/check-sites.mjs [--out <file>] [--timeout <ms>] [url ...]
//
// Without addresses it checks the `siteUrl` of every project in
// src/data/projects.ts. The deploy workflow runs it before `next build`.
//
// The result file's format is defined once, in src/lib/site-check.ts.
//
// Needs Node 22.18 or newer (it imports TypeScript files directly).
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { runLinkCheck } from "./link-check.mts";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
/** Where the build looks for the result (see src/lib/build-inputs.ts). */
const DEFAULT_OUT = resolve(ROOT, "site-check.json");
const DEFAULT_TIMEOUT = 15_000;

/**
 * @param {string[]} argv
 * @returns {{ out: string; timeout: number; urls: string[] }}
 */
function readArgs(argv) {
  /** @type {{ out: string; timeout: number; urls: string[] }} */
  const args = { out: DEFAULT_OUT, timeout: DEFAULT_TIMEOUT, urls: [] };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--out") args.out = resolve(argv[++i]);
    else if (argv[i] === "--timeout") args.timeout = Number(argv[++i]);
    else args.urls.push(argv[i]);
  }
  if (!Number.isFinite(args.timeout) || args.timeout <= 0) {
    args.timeout = DEFAULT_TIMEOUT;
  }
  return args;
}

/** The live sites of all projects, each address once. */
async function projectSites() {
  const { projects } = await import("../src/data/projects.ts");
  return [...new Set(projects.map((project) => project.siteUrl).filter(Boolean))];
}

try {
  const args = readArgs(process.argv.slice(2));
  const urls = args.urls.length > 0 ? args.urls : await projectSites();
  await runLinkCheck({ urls, out: args.out, timeout: args.timeout });
} catch (error) {
  // Never stop the deploy: without a result file every button stays.
  console.error(`check-sites: the check did not finish (${error instanceof Error ? error.message : error}).`);
  console.error("check-sites: no result was written, so no site is marked as ended.");
}
// No process.exit() here: on Windows it can crash Node while fetch is closing
// its connections. Every request has a time limit, so the script always ends.
process.exitCode = 0;

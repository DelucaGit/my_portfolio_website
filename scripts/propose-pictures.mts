// The monthly picture check's second step, from the command line: reads the
// picture check's report and proposes new pictures in an issue and a pull
// request, or creates nothing. Walkthrough films whose start page has
// changed are listed in the issue with the command to record them; with
// only films changed, it opens the issue alone. It never records a film.
// .github/workflows/monthly-picture-check.yml runs it after
// `npm run refresh:pictures -- --check`.
//
//   node scripts/propose-pictures.mts [--report picture-check.json]
//   node scripts/propose-pictures.mts --dry-run [--report <file>]
//
// For real it needs `gh` and `git`, GH_TOKEN set to a token that can write
// contents, issues and pull requests (PICTURE_CHECK_TOKEN in the workflow),
// and a checkout of main that git can push from. It retakes pictures with
// npm run refresh:pictures, commits them on a new pictures/<date> branch
// and never on main.
//
// --dry-run asks nothing of GitHub and changes nothing: it prints the issue
// and pull request it would create for the report's changed projects and
// films.
//
// What it decides, and the texts it writes, live in
// scripts/monthly-pictures.mts. Needs Node 22.18 or newer.
import { execFile } from "node:child_process";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { promisify } from "node:util";
import { parseArgs } from "node:util";
import { projects } from "../src/data/projects.ts";
import {
  proposeNewPictures,
  type PictureGit,
  type PictureGitHub,
} from "./monthly-pictures.mts";
import type { PictureCheckReport } from "./picture-check-report.mts";

const ROOT = resolve(import.meta.dirname, "..");
const run = promisify(execFile);

const { values: flags } = parseArgs({
  options: {
    report: { type: "string", default: "picture-check.json" },
    "dry-run": { type: "boolean", default: false },
  },
});
const dryRun = flags["dry-run"];

/** Runs a command in the repository and returns what it printed. */
async function output(command: string, args: string[], input?: string) {
  const child = run(command, args, { cwd: ROOT, maxBuffer: 16 * 1024 * 1024 });
  if (input !== undefined) child.child.stdin?.end(input);
  return (await child).stdout.trim();
}

/** "owner/name": from the workflow, or from git's origin. */
async function repository() {
  if (process.env.GITHUB_REPOSITORY) return process.env.GITHUB_REPOSITORY;
  const origin = await output("git", ["remote", "get-url", "origin"]);
  const match = origin.match(/github\.com[/:](.+?)(?:\.git)?$/);
  if (!match) throw new Error(`origin is not on GitHub: ${origin}`);
  return match[1];
}

const realGitHub: PictureGitHub = {
  async openPullRequests() {
    const list = await output("gh", [
      "pr",
      "list",
      "--state",
      "open",
      "--limit",
      "200",
      "--json",
      "number,headRefName,url",
    ]);
    return JSON.parse(list);
  },
  async openIssues() {
    const list = await output("gh", [
      "issue",
      "list",
      "--state",
      "open",
      "--limit",
      "500",
      "--json",
      "number,title,url",
    ]);
    return JSON.parse(list);
  },
  async createIssue({ title, body, labels }) {
    const url = await output(
      "gh",
      [
        "issue",
        "create",
        "--title",
        title,
        "--body-file",
        "-",
        ...labels.flatMap((label) => ["--label", label]),
      ],
      body,
    );
    return Number(url.split("/").at(-1));
  },
  async createPullRequest({ title, body, head, base }) {
    return output(
      "gh",
      [
        "pr",
        "create",
        "--title",
        title,
        "--body-file",
        "-",
        "--head",
        head,
        "--base",
        base,
      ],
      body,
    );
  },
};

const realGit: PictureGit = {
  baseSha: () => output("git", ["rev-parse", "HEAD"]),
  async changedFiles() {
    // -z: names as they are, without quotes, one after another.
    const status = await output("git", [
      "status",
      "--porcelain",
      "-z",
      "--",
      "public",
    ]);
    return status
      .split("\0")
      .filter(Boolean)
      .map((line) => line.slice(3));
  },
  async commitAndPush(branch, message) {
    await output("git", ["switch", "--create", branch]);
    await output("git", ["add", "--", "public"]);
    await output(
      "git",
      [
        "-c",
        "user.name=github-actions[bot]",
        "-c",
        "user.email=41898282+github-actions[bot]@users.noreply.github.com",
        "commit",
        "--file",
        "-",
      ],
      message,
    );
    await output("git", ["push", "origin", `HEAD:refs/heads/${branch}`]);
    return output("git", ["rev-parse", "HEAD"]);
  },
};

async function realRetake(slugs: string[]) {
  const { stdout } = await run(
    process.execPath,
    [resolve(ROOT, "scripts/refresh-pictures.mts"), ...slugs],
    { cwd: ROOT, maxBuffer: 16 * 1024 * 1024 },
  );
  console.log(stdout.trim());
}

/** Prints what it would send; asks GitHub nothing, changes nothing. */
function dryRunAdapters(report: PictureCheckReport) {
  const print = (heading: string, text: string) =>
    console.log(`\n===== ${heading} =====\n${text}`);
  const github: PictureGitHub = {
    async openPullRequests() {
      console.log("Dry run: open pull requests not asked for; taken as none.");
      return [];
    },
    async openIssues() {
      console.log("Dry run: open issues not asked for; taken as none.");
      return [];
    },
    async createIssue({ title, body, labels }) {
      print(`Issue (labels: ${labels.join(", ")})`, `${title}\n\n${body}`);
      return 0;
    },
    async createPullRequest({ title, body, head, base }) {
      print(`Pull request (${head} into ${base})`, `${title}\n\n${body}`);
      return "(dry run: no pull request)";
    },
  };
  const git: PictureGit = {
    baseSha: realGit.baseSha,
    // As if the retake had changed every changed project's pictures.
    async changedFiles() {
      return report.projects.flatMap((checked) =>
        checked.status === "changed"
          ? [
              checked.picture,
              `public/previews/${checked.slug}.webp`,
              `public/previews/${checked.slug}-sm.webp`,
            ]
          : [],
      );
    },
    async commitAndPush(branch, message) {
      print(`Commit on ${branch}`, message);
      return "AFTER_COMMIT_SHA";
    },
  };
  const retake = async (slugs: string[]) => {
    console.log(`Dry run: would retake ${slugs.join(", ")}.`);
  };
  return { github, git, retake };
}

try {
  const report = JSON.parse(
    await readFile(resolve(flags.report), "utf8"),
  ) as PictureCheckReport;
  const adapters = dryRun
    ? dryRunAdapters(report)
    : { github: realGitHub, git: realGit, retake: realRetake };
  await proposeNewPictures({
    report,
    projects,
    repository: await repository(),
    ...adapters,
  });
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}

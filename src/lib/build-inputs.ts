import { readFileSync } from "node:fs";
import { join } from "node:path";
// Relative paths, not @/: next.config.ts loads this module too, and its
// loader does not resolve the @/ alias from files under src/.
import { ideas as ideaData } from "../data/ideas";
import {
  projects as projectData,
  type Project,
  type ProjectSlug,
} from "../data/projects";
import { site } from "../data/site";
import type { BuildLogFile } from "./build-log";
import type { CheckedSite, SiteCheckResult } from "./site-check";
import type { WalkthroughFile } from "./walkthrough";

export type IdeaEntry = (typeof ideaData)[number];

/**
 * Everything the build is made from, already changed for the test scenario
 * when there is one. The project layer and the idea layer take what they get
 * here; neither knows that a test scenario exists.
 */
export type BuildInputs = {
  /** Every project, in the data file's order */
  projects: readonly Project[];
  /** The slug of the featured project: `featuredProject` in src/data/site.ts */
  featuredProject: ProjectSlug;
  ideas: readonly IdeaEntry[];
  checkedSites: Record<string, CheckedSite>;
  buildLog: BuildLogFile;
  walkthroughs: WalkthroughFile;
};

/**
 * A test scenario: the switches the tests' own builds set through `E2E_*`
 * variables (see tests/e2e/support/build-test-sites.ts). This module is the
 * only place that reads them. Hostinger's build sets none, so there the
 * scenario is empty and the site is built from the data files as they are.
 */
type TestScenario = {
  /** A project whose site counts as ended (E2E_ENDED_PROJECT) */
  endedProject?: ProjectSlug;
  /** Another project is the featured one (E2E_FEATURED_PROJECT) */
  featuredProject?: ProjectSlug;
  /** A project that is not in the data file, listed first (E2E_NEW_PROJECT) */
  newProject?: Project;
  /** An idea that has become this project (E2E_FORWARDED_IDEA) */
  forwardedIdea?: ProjectSlug;
  /** The build log file to read instead of the real one (E2E_BUILD_LOG_FILE) */
  buildLogFile?: string;
};

let scenario: TestScenario | undefined;
let inputs: BuildInputs | undefined;

/** The build's inputs, read once per build. */
export function getBuildInputs(): BuildInputs {
  inputs ??= readBuildInputs(getTestScenario());
  return inputs;
}

/**
 * The folder the build writes to, for next.config.ts. A build with a test
 * scenario always writes to its own folder, so it never overwrites out/,
 * the build Hostinger publishes:
 *  - out-ended/ when the scenario ends a project's site,
 *  - out-featured/ for every other scenario,
 *  - undefined (Next's own default, out/) without a scenario.
 */
export function getOutputDir(): string | undefined {
  const current = getTestScenario();
  if (current.endedProject) return "out-ended";
  if (Object.values(current).some((value) => value !== undefined)) {
    return "out-featured";
  }
  return undefined;
}

function readBuildInputs(current: TestScenario): BuildInputs {
  const listed = current.newProject
    ? [current.newProject, ...projectData]
    : projectData;
  return {
    projects: listed.map((project) =>
      project.slug === current.endedProject
        ? { ...project, siteStatus: "ended" as const }
        : project,
    ),
    featuredProject: current.featuredProject ?? site.featuredProject,
    ideas: current.forwardedIdea
      ? [...ideaData, { slug: current.forwardedIdea, becameProject: true }]
      : ideaData,
    checkedSites: readCheckedSites(),
    buildLog: readBuildLog(current.buildLogFile),
    walkthroughs: readWalkthroughs(),
  };
}

function getTestScenario(): TestScenario {
  scenario ??= readTestScenario();
  return scenario;
}

/**
 * Reads and checks the `E2E_*` variables once. A value that does not hold
 * stops the build with an error that names the variable.
 */
function readTestScenario(): TestScenario {
  const newProject = readNewProject(process.env.E2E_NEW_PROJECT);
  const known = newProject ? [newProject, ...projectData] : projectData;
  const projectNamed = (variable: string) =>
    readProjectSlug(variable, process.env[variable], known);

  return {
    endedProject: projectNamed("E2E_ENDED_PROJECT"),
    featuredProject: projectNamed("E2E_FEATURED_PROJECT"),
    newProject,
    forwardedIdea: projectNamed("E2E_FORWARDED_IDEA"),
    buildLogFile: process.env.E2E_BUILD_LOG_FILE || undefined,
  };
}

function scenarioError(variable: string, problem: string): Error {
  return new Error(`Test scenario: ${variable} ${problem}`);
}

/**
 * A slug the variable gives, checked against the projects the build lists
 * (the new project included). Only a listed slug becomes a `ProjectSlug`.
 */
function readProjectSlug(
  variable: string,
  value: string | undefined,
  known: readonly Project[],
): ProjectSlug | undefined {
  if (!value) return undefined;
  const isListed = (slug: string): slug is ProjectSlug =>
    known.some((project) => project.slug === slug);
  if (!isListed(value)) {
    throw scenarioError(variable, `names no project: "${value}"`);
  }
  return value;
}

/** The new project in E2E_NEW_PROJECT, checked field by field. */
function readNewProject(json: string | undefined): Project | undefined {
  if (!json) return undefined;
  const fail = (problem: string) => scenarioError("E2E_NEW_PROJECT", problem);

  let value: unknown;
  try {
    value = JSON.parse(json);
  } catch (cause) {
    throw new Error(
      `Test scenario: E2E_NEW_PROJECT is not valid JSON (${String(cause)})`,
    );
  }
  if (!isRecord(value)) throw fail("is not an object");

  for (const field of [
    "slug",
    "name",
    "tagline",
    "description",
    "siteUrl",
    "githubUrl",
  ]) {
    if (typeof value[field] !== "string") {
      throw fail(`has no text in "${field}"`);
    }
  }
  if (!value.slug) throw fail(`has an empty "slug"`);
  if (projectData.some((project) => project.slug === value.slug)) {
    throw fail(`uses the slug of a project that exists: "${value.slug}"`);
  }
  if (typeof value.year !== "number" || !Number.isInteger(value.year)) {
    throw fail(`has no whole number in "year"`);
  }
  for (const field of ["tags", "stack"]) {
    if (!isTextList(value[field])) throw fail(`has no list of texts in "${field}"`);
  }
  const { detail } = value;
  if (
    !isRecord(detail) ||
    !isTextList(detail.overview) ||
    !isRecord(detail.seo) ||
    typeof detail.seo.description !== "string"
  ) {
    throw fail(`needs "detail" with "overview" and "seo.description"`);
  }
  return value as Project;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isTextList(value: unknown): value is string[] {
  return (
    Array.isArray(value) && value.every((item) => typeof item === "string")
  );
}

/**
 * The link check's result file, written by `npm run check:sites`. It is not
 * in git, so Hostinger's build never has it: there no site counts as ended
 * through the check, only through `siteStatus: "ended"`.
 * SITE_CHECK_FILE points at another file (the tests use that).
 */
function readCheckedSites(): Record<string, CheckedSite> {
  const file =
    process.env.SITE_CHECK_FILE || join(process.cwd(), "site-check.json");
  try {
    const result = JSON.parse(
      readFileSync(file, "utf8"),
    ) as Partial<SiteCheckResult>;
    return result.sites ?? {};
  } catch {
    // No file, or a broken one: nothing is known, so every button stays.
    return {};
  }
}

function readBuildLog(file: string | undefined): BuildLogFile {
  const path = file ?? join(process.cwd(), "src", "data", "build-log.json");
  return JSON.parse(readFileSync(path, "utf8")) as BuildLogFile;
}

/** The recorded walkthroughs, written by `npm run record:walkthrough`. */
function readWalkthroughs(): WalkthroughFile {
  const file = join(process.cwd(), "src", "data", "walkthroughs.json");
  return JSON.parse(readFileSync(file, "utf8")) as WalkthroughFile;
}

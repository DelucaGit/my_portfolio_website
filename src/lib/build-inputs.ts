import { readFileSync } from "node:fs";
import { join } from "node:path";
// Relative paths, not @/: next.config.ts loads this module too, and its
// loader does not resolve the @/ alias from files under src/.
import { ideas as ideaData } from "../data/ideas";
import {
  MADE_FOR,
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
 * A test scenario: what the tests' own builds change (see
 * tests/e2e/support/build-test-sites.ts). It reaches the build as one value,
 * the E2E_SCENARIO variable, which `scenarioEnvironment` writes and this
 * module alone reads. Hostinger's build does not set it, so there the
 * scenario is empty and the site is built from the data files as they are.
 */
export type TestScenario = {
  /** A project whose site counts as ended */
  endedProject?: string;
  /** Another project is the featured one */
  featuredProject?: string;
  /** A project that is not in the data file, listed first */
  newProject?: Project;
  /** An idea that has become this project */
  forwardedIdea?: string;
  /** The build log file to read instead of the real one */
  buildLogFile?: string;
  /** The link check's result file to read instead of site-check.json */
  siteCheckFile?: string;
};

/** The scenario once the build has checked it: every slug names a project. */
type CheckedScenario = TestScenario & {
  endedProject?: ProjectSlug;
  featuredProject?: ProjectSlug;
  forwardedIdea?: ProjectSlug;
};

const SCENARIO_VARIABLE = "E2E_SCENARIO";

/** The environment a build needs to be built for the scenario. */
export function scenarioEnvironment(
  testScenario: TestScenario,
): Record<string, string> {
  return { [SCENARIO_VARIABLE]: JSON.stringify(testScenario) };
}

let scenario: CheckedScenario | undefined;
let inputs: BuildInputs | undefined;

/** The build's inputs, read once per build. */
export function getBuildInputs(): BuildInputs {
  inputs ??= readBuildInputs(getTestScenario());
  return inputs;
}

/** The folder the build writes to, for next.config.ts (see `outputDirOf`). */
export function getOutputDir(): string | undefined {
  return outputDirOf(getTestScenario());
}

/**
 * The folder a build for the scenario writes to. A build with a test
 * scenario always writes to its own folder, so it never overwrites out/,
 * the build Hostinger publishes:
 *  - out-ended/ when the scenario ends a project's site,
 *  - out-featured/ for every other scenario,
 *  - undefined (Next's own default, out/) without a scenario.
 * Two scenarios built in one test run must not share a folder:
 * tests/e2e/support/build-test-sites.ts stops the run when they would.
 */
export function outputDirOf(testScenario: TestScenario): string | undefined {
  if (testScenario.endedProject) return "out-ended";
  if (Object.values(testScenario).some((value) => value !== undefined)) {
    return "out-featured";
  }
  return undefined;
}

function readBuildInputs(current: CheckedScenario): BuildInputs {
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
    checkedSites: readCheckedSites(current.siteCheckFile),
    buildLog: readBuildLog(current.buildLogFile),
    walkthroughs: readWalkthroughs(),
  };
}

function getTestScenario(): CheckedScenario {
  scenario ??= readTestScenario(process.env[SCENARIO_VARIABLE]);
  return scenario;
}

const SCENARIO_FIELDS = [
  "endedProject",
  "featuredProject",
  "newProject",
  "forwardedIdea",
  "buildLogFile",
  "siteCheckFile",
] as const satisfies readonly (keyof TestScenario)[];

/**
 * Reads and checks the scenario once. A value that does not hold stops the
 * build with an error that names the field.
 */
function readTestScenario(json: string | undefined): CheckedScenario {
  if (!json) return {};
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch (cause) {
    throw new Error(
      `Test scenario: ${SCENARIO_VARIABLE} is not valid JSON (${String(cause)})`,
    );
  }
  if (!isRecord(parsed)) {
    throw new Error(`Test scenario: ${SCENARIO_VARIABLE} is not an object`);
  }
  const value = parsed;
  for (const field of Object.keys(value)) {
    if (!(SCENARIO_FIELDS as readonly string[]).includes(field)) {
      throw scenarioError(field, "is not a part of a test scenario");
    }
  }

  const newProject = readNewProject(value.newProject);
  const known = newProject ? [newProject, ...projectData] : projectData;
  const projectNamed = (field: string) =>
    readProjectSlug(field, value[field], known);

  return {
    endedProject: projectNamed("endedProject"),
    featuredProject: projectNamed("featuredProject"),
    newProject,
    forwardedIdea: projectNamed("forwardedIdea"),
    buildLogFile: readPath("buildLogFile", value.buildLogFile),
    siteCheckFile: readPath("siteCheckFile", value.siteCheckFile),
  };
}

function scenarioError(field: string, problem: string): Error {
  return new Error(`Test scenario: ${field} ${problem}`);
}

/**
 * A slug the field gives, checked against the projects the build lists
 * (the new project included). Only a listed slug becomes a `ProjectSlug`.
 */
function readProjectSlug(
  field: string,
  value: unknown,
  known: readonly Project[],
): ProjectSlug | undefined {
  if (value === undefined) return undefined;
  const isListed = (slug: unknown): slug is ProjectSlug =>
    known.some((project) => project.slug === slug);
  if (!isListed(value)) {
    throw scenarioError(field, `names no project: ${JSON.stringify(value)}`);
  }
  return value;
}

function readPath(field: string, value: unknown): string | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== "string" || !value) {
    throw scenarioError(field, "is not a file path");
  }
  return value;
}

/** The new project, checked field by field. */
function readNewProject(value: unknown): Project | undefined {
  if (value === undefined) return undefined;
  const fail = (problem: string) => scenarioError("newProject", problem);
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
  if (!(MADE_FOR as readonly unknown[]).includes(value.madeFor)) {
    throw fail(`needs "madeFor" to be one of: ${MADE_FOR.join(", ")}`);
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
 * A test scenario can point at another file.
 */
function readCheckedSites(
  file = join(process.cwd(), "site-check.json"),
): Record<string, CheckedSite> {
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

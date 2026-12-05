import { spawnSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  outputDirOf,
  scenarioEnvironment,
  type TestScenario,
} from "@/lib/build-inputs";
import type { SiteCheckResult } from "@/lib/site-check";
import { fixedBuildLog } from "./build-log-site";
import { endedCast } from "./ended-site";
import { otherFeaturedProject } from "./featured-site";
import { ideaThatBecameAProject } from "./forwarded-idea";
import { newProject } from "./new-project";

/**
 * Playwright's global setup: makes sure the two extra copies of the site
 * that some tests visit are built.
 *  - out-ended/: two projects have ended (ended-site.ts).
 *  - out-featured/: another project is the featured one (featured-site.ts).
 * Each is one extra `next build`, about a minute, and it only runs when the
 * folder is missing, older than out/ or built from other inputs.
 *
 * Each copy is a test scenario, handed to the build as the one value
 * src/lib/build-inputs.ts reads. Neither build can end up in production:
 * Hostinger runs its own build from the repository, where no scenario is
 * set. The scenario also makes next.config.ts write to the copy's own
 * folder, so the copies never overwrite out/.
 */
const ROOT = process.cwd();
const OUT = join(ROOT, "out");

const builtAt = (dir: string) => statSync(join(dir, "index.html")).mtimeMs;

/** Which copy each folder holds in this run (see `buildCopy`). */
const copyIn = new Map<string, string>();

/**
 * Builds one copy of the site for the scenario, unless it is up to date.
 *
 * `outputDirOf` picks the folder from what the scenario changes, so two
 * scenarios can be sent to the same folder (every scenario that ends no
 * project goes to out-featured/). The second would overwrite the first, and
 * the tests of the first would run against the wrong copy; so that stops
 * the run here instead. Give the new scenario a folder of its own in
 * `outputDirOf`.
 */
function buildCopy(
  what: string,
  scenario: TestScenario,
  /** What the scenario's files hold; a change means a new build. */
  fileContents: unknown,
) {
  const folder = outputDirOf(scenario);
  if (!folder) throw new Error(`The scenario for ${what} changes nothing`);
  const other = copyIn.get(folder);
  if (other) {
    throw new Error(
      `${what} would be built into ${folder}/, which already holds ${other}. ` +
        "Give the scenario a folder of its own in outputDirOf (src/lib/build-inputs.ts).",
    );
  }
  copyIn.set(folder, what);
  const inputs = JSON.stringify({ scenario, fileContents });
  const dir = join(ROOT, folder);
  const stamp = join(dir, "e2e-inputs.json");
  const fresh =
    existsSync(stamp) &&
    readFileSync(stamp, "utf8") === inputs &&
    builtAt(dir) >= builtAt(OUT);
  if (fresh) return;

  console.log(`\nBuilding ${folder}/ (${what}) …`);
  const build = spawnSync(
    process.execPath,
    [
      join(ROOT, "node_modules", "next", "dist", "bin", "next"),
      "build",
      "--webpack",
    ],
    {
      cwd: ROOT,
      env: { ...process.env, ...scenarioEnvironment(scenario) },
      encoding: "utf8",
    },
  );
  if (build.status !== 0) {
    throw new Error(
      `The build of ${folder}/ failed:\n${build.stdout}\n${build.stderr}`,
    );
  }
  writeFileSync(stamp, inputs);
}

export default function buildTestSites() {
  copyIn.clear();
  if (existsSync(join(ROOT, "site-check.json"))) {
    console.warn(
      "\nsite-check.json exists. If it marks a site as ended, out/ shows that " +
        "and the tests that expect every site button to work fail. " +
        "Delete the file and build again.\n",
    );
  }

  // The site with ended projects.
  const { markedEnded, foundEnded, unreachable } = endedCast();
  const sites: SiteCheckResult["sites"] = {
    [foundEnded.siteUrl]: { status: "ended", detail: "HTTP 404" },
    [unreachable.siteUrl]: { status: "unknown", detail: "HTTP 503" },
  };
  const tmp = join(tmpdir(), "portfolio-e2e-ended");
  mkdirSync(tmp, { recursive: true });
  const checkFile = join(tmp, "site-check.json");
  writeFileSync(
    checkFile,
    JSON.stringify({
      checkedAt: new Date().toISOString(),
      sites,
    } satisfies SiteCheckResult),
  );
  buildCopy(
    "the site with ended projects",
    {
      endedProject: markedEnded.slug,
      featuredProject: markedEnded.slug,
      siteCheckFile: checkFile,
    },
    sites,
  );

  const buildLog = fixedBuildLog();
  buildCopy(
    "the site with another featured project",
    {
      featuredProject: otherFeaturedProject().slug,
      newProject: newProject(),
      buildLogFile: writeFixedBuildLog(buildLog),
      forwardedIdea: ideaThatBecameAProject().slug,
    },
    buildLog,
  );
}

function writeFixedBuildLog(buildLog: ReturnType<typeof fixedBuildLog>): string {
  const dir = join(tmpdir(), "portfolio-e2e-build-log");
  mkdirSync(dir, { recursive: true });
  const file = join(dir, "build-log.json");
  writeFileSync(file, JSON.stringify(buildLog));
  return file;
}

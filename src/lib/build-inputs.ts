import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Project } from "@/data/projects";
import type { BuildLogFile } from "./build-log";
import type { CheckedSite, SiteCheckResult } from "./site-check";
import type { WalkthroughFile } from "./walkthrough";

export type BuildInputs = {
  endedForTest?: string;
  featuredForTest?: string;
  newProjectForTest?: Project;
  forwardedIdeaForTest?: string;
  checkedSites: Record<string, CheckedSite>;
  buildLog: BuildLogFile;
  walkthroughs: WalkthroughFile;
};

let inputs: BuildInputs | undefined;

/** The build's inputs, read once per build. */
export function getBuildInputs(): BuildInputs {
  inputs ??= {
    endedForTest: process.env.E2E_ENDED_PROJECT || undefined,
    featuredForTest: process.env.E2E_FEATURED_PROJECT || undefined,
    newProjectForTest: readNewProjectForTest(),
    forwardedIdeaForTest: process.env.E2E_FORWARDED_IDEA || undefined,
    checkedSites: readCheckedSites(),
    buildLog: readBuildLog(),
    walkthroughs: readWalkthroughs(),
  };
  return inputs;
}

function readNewProjectForTest(): Project | undefined {
  const json = process.env.E2E_NEW_PROJECT;
  return json ? (JSON.parse(json) as Project) : undefined;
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

function readBuildLog(): BuildLogFile {
  const file =
    process.env.E2E_BUILD_LOG_FILE ||
    join(process.cwd(), "src", "data", "build-log.json");
  return JSON.parse(readFileSync(file, "utf8")) as BuildLogFile;
}

/** The recorded walkthroughs, written by `npm run record:walkthrough`. */
function readWalkthroughs(): WalkthroughFile {
  const file = join(process.cwd(), "src", "data", "walkthroughs.json");
  return JSON.parse(readFileSync(file, "utf8")) as WalkthroughFile;
}

import { FEATURED_SITE } from "./featured-site";
import { NEW_PROJECT_REPOSITORY } from "./new-project";
import { allProjects, type Project } from "./site";

/**
 * The build log is tested on the copy of the site in out-featured/, which
 * reads a fixed build log file instead of src/data/build-log.json.
 */
export const BUILD_LOG_SITE = FEATURED_SITE;

export const OLDER_MERGE_COUNT = 20;

const olderMerges = Array.from({ length: OLDER_MERGE_COUNT }, (_, index) => ({
  number: 100 + index,
  mergedAt: new Date(Date.UTC(2026, 7, 1 + index, 12)).toISOString(),
  line: `Äldre ändring nummer ${index + 1}`,
  fromTitle: false,
}));

export type FixedMerge = {
  number: number;
  mergedAt: string;
  line: string;
  fromTitle: boolean;
};

type SwitchedOn = Project & { buildLog: { repository: string } };

const hasBuildLog = (project: Project): project is SwitchedOn =>
  Boolean(project.buildLog);

/**
 * Which project plays which part, picked from the project data. Whether a
 * project has a build log is up to its `buildLog` line there; the tests only
 * look at which projects have one.
 */
export function buildLogCast() {
  const projects = allProjects();
  const switchedOn = projects.filter(hasBuildLog);
  const switchedOff = projects.find(
    (project) => !hasBuildLog(project) && project.githubUrl,
  );
  if (!switchedOn[1] || !switchedOff) {
    throw new Error(
      "build-log-site: needs two projects with a build log, and one without that has a repository",
    );
  }
  return {
    /** Has a build log, and the file has many lines for it. */
    switchedOn: switchedOn[0],
    /** Has a build log, but the file has no lines for it. */
    withoutEntries: switchedOn[1],
    /**
     * Has no build log, though the file has lines under its repository:
     * they must never show.
     */
    switchedOff,
  };
}

const repositoryOf = (project: Project) =>
  project.githubUrl.replace("https://github.com/", "");

/** The lines for the project with a build log, oldest first. */
export const switchedOnMerges: FixedMerge[] = [
  ...olderMerges,
  {
    number: 3,
    mergedAt: "2026-09-28T09:15:00Z",
    line: "Startsidan visar vägen till den nya appen",
    fromTitle: false,
  },
  {
    number: 5,
    mergedAt: "2026-10-04T14:02:00Z",
    line: "Add Playwright tests for the menu",
    fromTitle: true,
  },
  {
    number: 9,
    mergedAt: "2026-11-12T08:40:00Z",
    line: "Knappen Boka nu syns i menyn hela tiden",
    fromTitle: false,
  },
];

/** The lines for the new project: ten or fewer. */
export const newProjectMerges: FixedMerge[] = [
  {
    number: 1,
    mergedAt: "2026-11-20T10:00:00Z",
    line: "Testbygget har fått sin första sida",
    fromTitle: false,
  },
  {
    number: 2,
    mergedAt: "2026-11-27T16:30:00Z",
    line: "Testbygget visar sin meny på mobilen",
    fromTitle: false,
  },
];

/** Lines under the repository of the project without a build log. */
export const switchedOffMerges: FixedMerge[] = [
  {
    number: 2,
    mergedAt: "2026-10-01T10:00:00Z",
    line: "Den här raden får aldrig synas",
    fromTitle: false,
  },
];

/** The fixed build log file the copy of the site reads. */
export function fixedBuildLog(): Record<string, FixedMerge[]> {
  const { switchedOn, switchedOff } = buildLogCast();
  return {
    [switchedOn.buildLog.repository]: switchedOnMerges,
    [NEW_PROJECT_REPOSITORY]: newProjectMerges,
    [repositoryOf(switchedOff)]: switchedOffMerges,
  };
}

export const shownDates = ["28 sep", "4 okt", "12 nov"];

export const pullRequestHref = (repository: string, number: number) =>
  `https://github.com/${repository}/pull/${number}`;

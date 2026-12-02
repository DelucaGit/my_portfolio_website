import { readFile, writeFile } from "node:fs/promises";
import { isDeepStrictEqual } from "node:util";
import type { Project } from "../src/data/projects.ts";
import type { BuildLogFile, Merge } from "../src/lib/build-log.ts";

type ClosedPullRequest = {
  number: number;
  title: string;
  body: string | null;
  merged_at: string | null;
};

type MergedPullRequest = ClosedPullRequest & { merged_at: string };

export type UpdateBuildLogOptions = {
  projects: readonly Pick<Project, "slug" | "buildLog">[];
  file: string;
  token: string;
  fetch: (url: string, init: RequestInit) => Promise<Response>;
};

const GITHUB_API_VERSION = "2022-11-28";

const PORTFOLIO_LINE = /^Portfolio:(.*)$/m;

export async function updateBuildLog(options: UpdateBuildLogOptions) {
  const log: BuildLogFile = {};
  for (const project of options.projects) {
    if (!project.buildLog) continue;
    const { repository } = project.buildLog;
    const pullRequests = await fetchClosedPullRequests(repository, options);
    log[repository] = pullRequests
      .filter(isMerged)
      .map(toMerge)
      .sort((a, b) => a.mergedAt.localeCompare(b.mergedAt));
  }
  if (isDeepStrictEqual(await readBuildLogFile(options.file), log)) {
    return { changed: false };
  }
  await writeFile(options.file, `${JSON.stringify(log, null, 2)}\n`);
  return { changed: true };
}

async function readBuildLogFile(file: string): Promise<unknown> {
  try {
    return JSON.parse(await readFile(file, "utf8"));
  } catch {
    return undefined;
  }
}

async function fetchClosedPullRequests(
  repository: string,
  { token, fetch }: UpdateBuildLogOptions,
): Promise<ClosedPullRequest[]> {
  const pullRequests: ClosedPullRequest[] = [];
  let url: string | undefined =
    `https://api.github.com/repos/${repository}/pulls?state=closed&per_page=100`;
  while (url) {
    const response = await fetch(url, {
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${token}`,
        "X-GitHub-Api-Version": GITHUB_API_VERSION,
      },
    });
    if (!response.ok) {
      throw new Error(
        `GitHub answered ${response.status} for the pull requests of ${repository}: ${await response.text()}`,
      );
    }
    pullRequests.push(...((await response.json()) as ClosedPullRequest[]));
    url = nextPage(response.headers.get("link"));
  }
  return pullRequests;
}

function nextPage(link: string | null) {
  return link?.match(/<([^>]+)>;\s*rel="next"/)?.[1];
}

function isMerged(
  pullRequest: ClosedPullRequest,
): pullRequest is MergedPullRequest {
  return pullRequest.merged_at !== null;
}

function toMerge(pullRequest: MergedPullRequest): Merge {
  const line = pullRequest.body?.match(PORTFOLIO_LINE)?.[1].trim();
  return {
    number: pullRequest.number,
    mergedAt: pullRequest.merged_at,
    line: line || pullRequest.title,
    fromTitle: !line,
  };
}

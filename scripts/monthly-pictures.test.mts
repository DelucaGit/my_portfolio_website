import { test } from "node:test";
import assert from "node:assert/strict";
import type { Project } from "../src/data/projects.ts";
import type {
  CheckedProject,
  PictureCheckReport,
} from "./picture-check-report.mts";
import {
  proposeNewPictures,
  type PictureGit,
  type PictureGitHub,
  type ProposalOptions,
} from "./monthly-pictures.mts";

/**
 * The monthly picture check, after the check has written its report: what
 * it proposes, with a made-up GitHub and a made-up git that only remember
 * what they were asked. No site, no GitHub, no repository is touched.
 */

function project(slug: string, changes: Partial<Project> = {}): Project {
  return {
    slug,
    name: slug,
    tagline: `${slug} tagline`,
    description: `${slug} description`,
    siteUrl: `https://${slug}.example/`,
    githubUrl: "",
    tags: [],
    madeFor: "customer",
    year: 2026,
    stack: [],
    image: "hero-viewport.png",
    detail: { overview: [], seo: { description: `${slug} seo` } },
    ...changes,
  } as Project;
}

const changed = (slug: string, share = 0.5): CheckedProject => ({
  slug,
  status: "changed",
  picture: `public/projects/${slug}/hero-viewport.png`,
  changedShare: share,
  threshold: 0.05,
});

const unchanged = (slug: string): CheckedProject => ({
  slug,
  status: "unchanged",
  picture: `public/projects/${slug}/hero-viewport.png`,
  changedShare: 0,
  threshold: 0.05,
});

function report(projects: CheckedProject[]): PictureCheckReport {
  return {
    checkedAt: "2026-12-01T05:00:00.000Z",
    threshold: 0.05,
    tolerance: 24,
    projects,
  };
}

/** Everything the run asked GitHub and git for, in order. */
type Asked = string[];

/** A GitHub with the given open pull requests, that hands out numbers. */
function fakeGitHub(
  asked: Asked,
  open: { number: number; headRefName: string; url: string }[] = [],
): PictureGitHub & {
  issues: Parameters<PictureGitHub["createIssue"]>[0][];
  pullRequests: Parameters<PictureGitHub["createPullRequest"]>[0][];
} {
  const issues: Parameters<PictureGitHub["createIssue"]>[0][] = [];
  const pullRequests: Parameters<PictureGitHub["createPullRequest"]>[0][] = [];
  return {
    issues,
    pullRequests,
    async openPullRequests() {
      asked.push("list open pull requests");
      return open;
    },
    async createIssue(issue) {
      asked.push("create issue");
      issues.push(issue);
      return 301;
    },
    async createPullRequest(pullRequest) {
      asked.push("create pull request");
      pullRequests.push(pullRequest);
      return "https://github.com/owner/repo/pull/302";
    },
  };
}

/**
 * A git whose working tree, after a retake, has changed the given files,
 * on a main at commit "base".
 */
function fakeGit(
  asked: Asked,
  changedFiles: string[],
): PictureGit & { commits: { branch: string; message: string }[] } {
  const commits: { branch: string; message: string }[] = [];
  return {
    commits,
    async baseSha() {
      return "base";
    },
    async changedFiles() {
      return changedFiles;
    },
    async commitAndPush(branch, message) {
      asked.push(`commit and push ${branch}`);
      commits.push({ branch, message });
      return "after";
    },
  };
}

const quiet = { log() {} };

function options(
  asked: Asked,
  changes: Partial<ProposalOptions> = {},
): ProposalOptions {
  return {
    report: report([]),
    projects: [],
    repository: "owner/repo",
    github: fakeGitHub(asked),
    git: fakeGit(asked, []),
    retake: async (slugs) => {
      asked.push(`retake ${slugs.join(" ")}`);
    },
    console: quiet,
    ...changes,
  };
}

test("with no changed project, nothing is retaken and nothing created", async () => {
  const asked: Asked = [];

  const outcome = await proposeNewPictures(
    options(asked, {
      projects: [project("samma")],
      report: report([
        unchanged("samma"),
        { slug: "nere", status: "failed", reason: "the site could not be shot" },
      ]),
    }),
  );

  assert.deepEqual(outcome, {
    created: false,
    reason: "No project's site has changed its look.",
  });
  assert.deepEqual(asked, ["list open pull requests"]);
});

test("while a picture pull request is open, nothing is retaken and nothing created", async () => {
  const asked: Asked = [];

  const outcome = await proposeNewPictures(
    options(asked, {
      projects: [project("ny")],
      report: report([changed("ny")]),
      github: fakeGitHub(asked, [
        { number: 7, headRefName: "feat/40-other-work", url: "u7" },
        {
          number: 9,
          headRefName: "pictures/2026-11-01",
          url: "https://github.com/owner/repo/pull/9",
        },
      ]),
    }),
  );

  assert.deepEqual(outcome, {
    created: false,
    reason:
      "A picture pull request is still open: https://github.com/owner/repo/pull/9",
  });
  assert.deepEqual(asked, ["list open pull requests"]);
});

test("with changed projects, it retakes only them, then opens an issue and a pull request that closes it", async () => {
  const asked: Asked = [];
  const github = fakeGitHub(asked);
  const git = fakeGit(asked, [
    "public/projects/ny/hero-viewport.png",
    "public/previews/ny.webp",
    "public/previews/ny-sm.webp",
  ]);

  const outcome = await proposeNewPictures(
    options(asked, {
      projects: [project("ny"), project("samma")],
      report: report([changed("ny"), unchanged("samma")]),
      github,
      git,
    }),
  );

  assert.deepEqual(outcome, {
    created: true,
    issue: 301,
    pullRequest: "https://github.com/owner/repo/pull/302",
  });
  assert.deepEqual(asked, [
    "list open pull requests",
    "retake ny",
    "create issue",
    "commit and push pictures/2026-12-01",
    "create pull request",
  ]);
  assert.deepEqual(github.issues[0].labels, ["ready-for-human"]);
  const pullRequest = github.pullRequests[0];
  assert.equal(pullRequest.head, "pictures/2026-12-01");
  assert.equal(pullRequest.base, "main");
  assert.match(pullRequest.body, /^Closes #301\.$/m);
  assert.match(git.commits[0].message, /Refs #301/);
});

test("the pull request shows each picture before (on main) and after (on its own commit)", async () => {
  const asked: Asked = [];
  const github = fakeGitHub(asked);

  await proposeNewPictures(
    options(asked, {
      projects: [project("ny")],
      report: report([changed("ny")]),
      github,
      git: fakeGit(asked, ["public/projects/ny/hero-viewport.png"]),
    }),
  );

  const { body } = github.pullRequests[0];
  assert.ok(
    body.includes(
      "https://github.com/owner/repo/blob/base/public/projects/ny/hero-viewport.png?raw=true",
    ),
  );
  assert.ok(
    body.includes(
      "https://github.com/owner/repo/blob/after/public/projects/ny/hero-viewport.png?raw=true",
    ),
  );
});

test("a project whose retake changed no picture is left out; with none left, nothing is created", async () => {
  // The site could be shot for the check but not for the retake.
  const asked: Asked = [];
  const github = fakeGitHub(asked);

  const outcome = await proposeNewPictures(
    options(asked, {
      projects: [
        project("ny", { name: "Ny" }),
        project("nere", { name: "Nere" }),
      ],
      report: report([changed("ny"), changed("nere")]),
      github,
      git: fakeGit(asked, ["public/projects/ny/hero-viewport.png"]),
    }),
  );

  assert.equal(outcome.created, true);
  const { body } = github.pullRequests[0];
  assert.match(body, /### Ny/);
  assert.doesNotMatch(body, /### Nere/);

  const none: Asked = [];
  const nothing = await proposeNewPictures(
    options(none, {
      projects: [project("nere")],
      report: report([changed("nere")]),
      git: fakeGit(none, []),
    }),
  );
  assert.deepEqual(nothing, {
    created: false,
    reason: "The retake changed no picture.",
  });
  assert.deepEqual(none, ["list open pull requests", "retake nere"]);
});

/** Runs a proposal for the given projects, all changed, and returns it. */
async function propose(projects: Project[], extra: CheckedProject[] = []) {
  const asked: Asked = [];
  const github = fakeGitHub(asked);
  await proposeNewPictures(
    options(asked, {
      projects,
      report: report([
        ...projects.map((each) => changed(each.slug, 0.123)),
        ...extra,
      ]),
      github,
      git: fakeGit(
        asked,
        projects.map((each) => `public/projects/${each.slug}/hero-viewport.png`),
      ),
    }),
  );
  return { issue: github.issues[0], pullRequest: github.pullRequests[0] };
}

test("the pull request lists each project's picture texts and descriptions to read again", async () => {
  const { pullRequest } = await propose([
    project("ny", {
      name: "Ny",
      imageAlt: "Startsidan med en stor bild",
      tagline: "En kort rad",
      description: "En längre beskrivning",
      detail: {
        overview: ["Första stycket", "Andra stycket"],
        media: {
          hero: { src: "hero-viewport.png", alt: "Startsidan överst" },
        },
        seo: { description: "Text för sökmotorer" },
      } as unknown as Project["detail"],
    }),
  ]);

  for (const text of [
    "Startsidan med en stor bild",
    "Startsidan överst",
    "En kort rad",
    "En längre beskrivning",
    "Första stycket",
    "Andra stycket",
    "Text för sökmotorer",
  ]) {
    assert.ok(pullRequest.body.includes(`"${text}"`), text);
  }
  assert.ok(pullRequest.body.includes("12.3 %"));
});

test("the case page's first picture's text is listed only when it is the main picture", async () => {
  const { pullRequest } = await propose([
    project("ny", {
      detail: {
        overview: [],
        media: { hero: { src: "another.png", alt: "En annan bild" } },
        seo: { description: "" },
      } as unknown as Project["detail"],
    }),
  ]);

  assert.ok(!pullRequest.body.includes("En annan bild"));
});

test("sites the check could not shoot are listed as a note in the issue", async () => {
  const { issue } = await propose(
    [project("ny")],
    [
      {
        slug: "nere",
        status: "failed",
        reason: "the site could not be shot (net::ERR_NAME_NOT_RESOLVED)",
      },
      { slug: "utan-sida", status: "skipped", reason: "no live site" },
    ],
  );

  assert.match(issue.body, /> \[!NOTE\]/);
  assert.ok(
    issue.body.includes(
      "> - `nere`: the site could not be shot (net::ERR_NAME_NOT_RESOLVED)",
    ),
  );
  assert.ok(!issue.body.includes("utan-sida"));
});

test("the titles name the projects, and the pull request ends with its Portfolio line", async () => {
  const two = await propose([
    project("a", { name: "Zenith Kampsport" }),
    project("b", { name: "Takkoll" }),
  ]);
  assert.equal(
    two.pullRequest.title,
    "Show how Zenith Kampsport and Takkoll look today in their pictures",
  );
  assert.equal(
    two.issue.title,
    "Update the pictures of Zenith Kampsport and Takkoll: their sites have changed",
  );
  assert.ok(two.pullRequest.body.startsWith(`# ${two.pullRequest.title}\n`));
  assert.equal(
    two.pullRequest.body.trimEnd().split("\n").at(-1),
    "Portfolio: Byter till aktuella bilder av Zenith Kampsport och Takkoll",
  );

  const many = await propose(
    ["a", "b", "c", "d"].map((slug) => project(slug)),
  );
  assert.equal(
    many.pullRequest.title,
    "Show how 4 projects look today in their pictures",
  );
  assert.equal(
    many.pullRequest.body.trimEnd().split("\n").at(-1),
    "Portfolio: Byter till aktuella bilder av 4 projekt",
  );
});

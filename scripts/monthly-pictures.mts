// The monthly picture check's second half: reads the picture check's report
// and decides what to propose. With projects whose sites have changed, it
// retakes only their pictures and opens one issue and one pull request that
// closes it; with none, or while an earlier picture pull request is still
// open, it creates nothing. It never commits to main: the owner merges.
//
// It reaches GitHub, git and the browser only through the adapters it is
// given: scripts/propose-pictures.mts gives it the real ones (or, with
// --dry-run, ones that only print), the tests made-up ones.
import type { Project } from "../src/data/projects.ts";
import type { PictureCheckReport } from "./picture-check-report.mts";

/** Every branch the monthly picture check opens starts with this. */
export const PICTURE_BRANCH_PREFIX = "pictures/";

/** The label the monthly issue gets: a person reviews the pull request. */
export const PICTURE_ISSUE_LABEL = "ready-for-human";

export type OpenPullRequest = {
  number: number;
  headRefName: string;
  url: string;
};

/** What the run asks of GitHub. */
export type PictureGitHub = {
  openPullRequests(): Promise<OpenPullRequest[]>;
  /** Returns the new issue's number */
  createIssue(issue: {
    title: string;
    body: string;
    labels: string[];
  }): Promise<number>;
  /** Returns the new pull request's address */
  createPullRequest(pullRequest: {
    title: string;
    body: string;
    head: string;
    base: string;
  }): Promise<string>;
};

/** What the run asks of the repository it runs in, checked out at main. */
export type PictureGit = {
  /** The commit main is at: the "before" pictures are linked there */
  baseSha(): Promise<string>;
  /** The files the retake changed, relative to the repository's root */
  changedFiles(): Promise<string[]>;
  /** Commits every change on a new branch, pushes it, returns the commit */
  commitAndPush(branch: string, message: string): Promise<string>;
};

export type ProposalOptions = {
  report: PictureCheckReport;
  projects: readonly Project[];
  /** "owner/name" on GitHub, for the picture links */
  repository: string;
  github: PictureGitHub;
  git: PictureGit;
  /** Retakes the pictures of these projects (npm run refresh:pictures) */
  retake: (slugs: string[]) => Promise<void>;
  /** Where the outcome is printed; defaults to the real console */
  console?: Pick<Console, "log">;
};

export type Proposal =
  | { created: false; reason: string }
  | { created: true; issue: number; pullRequest: string };

/** Reads the report and proposes new pictures, or explains why not. */
export async function proposeNewPictures(
  options: ProposalOptions,
): Promise<Proposal> {
  const { report, github, console = globalThis.console } = options;
  const nothing = (reason: string): Proposal => {
    console.log(reason);
    return { created: false, reason };
  };

  const open = (await github.openPullRequests()).find((pullRequest) =>
    pullRequest.headRefName.startsWith(PICTURE_BRANCH_PREFIX),
  );
  if (open) {
    return nothing(`A picture pull request is still open: ${open.url}`);
  }

  const changed = report.projects.flatMap((checked) =>
    checked.status === "changed" ? [checked] : [],
  );
  if (changed.length === 0) {
    return nothing("No project's site has changed its look.");
  }

  await options.retake(changed.map((checked) => checked.slug));
  // A site that answered the check may not answer the retake: only the
  // projects whose main picture really changed are proposed.
  const files = await options.git.changedFiles();
  const proposed = changed.flatMap((checked) => {
    const project = options.projects.find(
      (candidate) => candidate.slug === checked.slug,
    );
    return project && files.includes(checked.picture)
      ? [{ project, picture: checked.picture, share: checked.changedShare }]
      : [];
  });
  if (proposed.length === 0) {
    return nothing("The retake changed no picture.");
  }

  const failed = report.projects.flatMap((checked) =>
    checked.status === "failed" ? [checked] : [],
  );
  const proposal: PictureProposal = {
    checkedAt: report.checkedAt,
    threshold: report.threshold,
    tolerance: report.tolerance,
    projects: proposed,
    failed,
    files: files.filter((file) =>
      proposed.some(({ project }) => isPictureOf(file, project.slug)),
    ),
  };

  const baseSha = await options.git.baseSha();
  const issue = await github.createIssue({
    ...monthlyIssue(proposal),
    labels: [PICTURE_ISSUE_LABEL],
  });
  const branch = pictureBranch(report.checkedAt);
  const headSha = await options.git.commitAndPush(
    branch,
    commitMessage(proposal, issue),
  );
  const pullRequest = await github.createPullRequest({
    ...picturePullRequest(proposal, {
      issue,
      repository: options.repository,
      baseSha,
      headSha,
    }),
    head: branch,
    base: "main",
  });
  console.log(`Opened issue #${issue} and ${pullRequest}`);
  return { created: true, issue, pullRequest };
}

/** What the monthly check proposes, as the issue and pull request tell it. */
export type PictureProposal = {
  checkedAt: string;
  threshold: number;
  tolerance: number;
  /** The projects whose new pictures are proposed, in the data's order */
  projects: { project: Project; picture: string; share: number }[];
  /** The sites the check could not shoot */
  failed: { slug: string; reason: string }[];
  /** Every file the retake changed for those projects */
  files: string[];
};

/** The branch a month's pictures are proposed on: pictures/2026-12-01. */
export function pictureBranch(checkedAt: string) {
  return `${PICTURE_BRANCH_PREFIX}${checkedAt.slice(0, 10)}`;
}

/** Whether a file is one of the project's main picture or previews. */
function isPictureOf(file: string, slug: string) {
  return (
    file.startsWith(`public/projects/${slug}/`) ||
    file === `public/previews/${slug}.webp` ||
    file === `public/previews/${slug}-sm.webp`
  );
}

/**
 * The texts that describe a project's main picture or its site, which a new
 * picture can make wrong. The case page's first picture counts only when it
 * is the main picture's file.
 */
export function textsToReview(project: Project) {
  const texts: { what: string; field: string; text: string }[] = [];
  const add = (what: string, field: string, text: string | undefined) => {
    if (text) texts.push({ what, field, text });
  };
  add("The main picture's description for screen readers", "imageAlt", project.imageAlt);
  const hero = project.detail.media?.hero;
  if (hero && hero.src === project.image) {
    add(
      "The same picture's description at the top of the case page",
      "detail.media.hero.alt",
      hero.alt,
    );
  }
  add("The short line under the project's name", "tagline", project.tagline);
  add("The description in the project list", "description", project.description);
  project.detail.overview.forEach((paragraph, at) =>
    add(
      `The case page's overview, paragraph ${at + 1}`,
      `detail.overview[${at}]`,
      paragraph,
    ),
  );
  add(
    "The description search engines show",
    "detail.seo.description",
    project.detail.seo.description,
  );
  return texts;
}

/** "A", "A and B", "A, B and C" (or "och" in Swedish). */
function list(items: string[], and = "and") {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} ${and} ${items.at(-1)}`;
}

function percent(share: number) {
  return `${(share * 100).toFixed(1)} %`;
}

/** "1 December 2026" */
function day(checkedAt: string) {
  return new Date(checkedAt).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

function names(proposal: PictureProposal, and = "and") {
  const all = proposal.projects.map(({ project }) => project.name);
  return all.length > 3
    ? `${all.length} ${and === "and" ? "projects" : "projekt"}`
    : list(all, and);
}

/** The issue: what changed and what is left for a person to do. */
export function monthlyIssue(proposal: PictureProposal) {
  const title = `Update the pictures of ${names(proposal)}: their sites have changed`;
  const lines = [
    "## What to build",
    "",
    `The monthly picture check of ${day(proposal.checkedAt)} found that the live sites of ${list(proposal.projects.map(({ project }) => project.name))} no longer look like their pictures on the portfolio. A pull request with new pictures, taken from the live sites, closes this issue. Look at the new pictures, read the texts the pull request lists for each project, rewrite what no longer fits on the pull request's branch, and merge it.`,
    "",
    "## Background",
    "",
    "Every project with a live site has a main picture and two previews: screenshots of the customer's site. They go stale when the site changes. Once a month a workflow shoots each site twice and compares the shots with today's main picture; a project counts as changed when both shots differ by at least the threshold. Texts are never rewritten automatically.",
    "",
    "## Tasks",
    "",
    ...proposal.projects.flatMap(({ project, share }) => [
      `- [ ] ${project.name}: look at the new pictures (${percent(share)} of the main picture changed) and read its texts again.`,
    ]),
    "- [ ] Merge the pull request. Hostinger publishes the new pictures then.",
  ];
  if (proposal.failed.length > 0) {
    lines.push(
      "",
      "> [!NOTE]",
      "> These sites could not be checked this month. Their pictures stay as they are; next month's check tries again.",
      ">",
      ...proposal.failed.map(({ slug, reason }) => `> - \`${slug}\`: ${reason}`),
    );
  }
  return { title, body: `${lines.join("\n")}\n` };
}

function commitMessage(proposal: PictureProposal, issue: number) {
  return [
    `Show how ${names(proposal)} look today in their pictures`,
    "",
    `The monthly picture check of ${day(proposal.checkedAt)} found that their live sites have changed. The main picture and both previews are retaken with npm run refresh:pictures; the texts are not touched.`,
    "",
    `Refs #${issue}`,
  ].join("\n");
}

/**
 * The pull request, written by the owner's rules for pull requests: for a
 * reader who was not part of the work, with the pictures before and after.
 */
export function picturePullRequest(
  proposal: PictureProposal,
  links: { issue: number; repository: string; baseSha: string; headSha: string },
) {
  const title = `Show how ${names(proposal)} look today in their pictures`;
  const url = (sha: string, path: string) =>
    `https://github.com/${links.repository}/blob/${sha}/${path}?raw=true`;
  const when = day(proposal.checkedAt);
  const several = proposal.projects.length > 1;

  const lines = [
    `# ${title}`,
    "",
    "> [!NOTE]",
    `> **In short:** the pictures of ${list(proposal.projects.map(({ project }) => project.name))} on the portfolio showed ${several ? "their sites" : "the site"} as ${several ? "they" : "it"} once looked. This swaps in new pictures taken from the live ${several ? "sites" : "site"} on ${when}, so visitors see what the customer has today.`,
    "",
    `Closes #${links.issue}.`,
    "",
    "## Why",
    "",
    "The portfolio shows each project with a screenshot of its live site: a main picture, which is also the first picture on the project's own page, and a smaller preview in the project list. The customers keep working on their sites, so these screenshots slowly stop matching what a visitor finds when they click through.",
    "",
    `Once a month a workflow shoots every live site and compares the new shot with today's main picture. ${several ? "These sites have" : "This site has"} changed by more than the threshold on two shots in a row, so it is not a passing banner or a slideshow caught mid-turn.`,
    "",
    "## What changes",
    "",
  ];
  for (const { project, share } of proposal.projects) {
    lines.push(
      `### ${project.name}`,
      "",
      `**Before:** the main picture and the previews showed ${project.name}'s site as it looked when they were last taken.`,
      "",
      `**Now:** they show the site as it looked on ${when}. ${percent(share)} of the main picture's pixels have changed. The file names, sizes and formats stay the same, so nothing else on the portfolio has to change.`,
      "",
      "A new picture can make the texts around it wrong. Read these again and rewrite on this branch what no longer fits:",
      "",
      ...textsToReview(project).map(({ what, text }) => `- ${what}: "${text}"`),
      "",
    );
  }
  lines.push("## Proof that it works", "");
  for (const { project, picture } of proposal.projects) {
    lines.push(
      `**${project.name}**`,
      "",
      "| Before | Now |",
      "| --- | --- |",
      `| ![${project.name} before](${url(links.baseSha, picture)}) | ![${project.name} now](${url(links.headSha, picture)}) |`,
      "",
    );
  }
  lines.push(
    "## How risky is this",
    "",
    "It is easy to undo: reverting this pull request puts the old pictures back. Only picture files change; no text and no code.",
    "",
    "It touches only the pictures of the projects above. If a new picture turns out wrong, for example with a cookie banner in it, the portfolio still works and only shows a worse picture until it is retaken.",
    "",
    "## Testing",
    "",
    "- [x] Each site was shot twice in a row, and both shots differed from today's main picture by at least the threshold.",
    "- [x] The new pictures were taken with the same command, names, sizes and formats as the old ones.",
    "- [ ] Nobody has looked at the new pictures yet.",
    "- [ ] Nobody has read the texts listed above against the new pictures yet.",
    "",
    "> [!WARNING]",
    "> A workflow opened this pull request, and no person has looked at it yet. Look at the pictures and read the texts before you merge; the pull request checks run on it as on any other.",
    "",
    "<details><summary>Technical details (for code review)</summary>",
    "",
    "- Opened by `.github/workflows/monthly-picture-check.yml`, which runs `npm run refresh:pictures -- --check` and then `scripts/propose-pictures.mts` (decisions in `scripts/monthly-pictures.mts`).",
    `- Threshold ${percent(proposal.threshold)} of the main picture's pixels, a pixel counting as changed when a colour channel moves more than ${proposal.tolerance} (\`CHANGE_THRESHOLD\`, \`PIXEL_TOLERANCE\` in \`scripts/picture-difference.mts\`). The share given is the lower of the two shots'.`,
    `- Before pictures are linked at main's commit \`${links.baseSha}\`, after pictures at this branch's commit \`${links.headSha}\`.`,
    "- Files changed:",
    ...proposal.files.map((file) => `  - \`${file}\``),
    "- The texts to review, by field in `src/data/projects.ts`:",
    ...proposal.projects.map(
      ({ project }) =>
        `  - \`${project.slug}\`: ${textsToReview(project)
          .map(({ field }) => `\`${field}\``)
          .join(", ")}`,
    ),
  );
  if (proposal.failed.length > 0) {
    lines.push(
      "- Sites the check could not shoot (listed in the issue too):",
      ...proposal.failed.map(({ slug, reason }) => `  - \`${slug}\`: ${reason}`),
    );
  }
  lines.push(
    "",
    "</details>",
    "",
    "Opened by the monthly picture check, a GitHub Actions workflow.",
    "",
    `Portfolio: Byter till aktuella bilder av ${names(proposal, "och")}`,
  );
  return { title, body: `${lines.join("\n")}\n` };
}

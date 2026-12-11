// The monthly picture check's second half: reads the picture check's report
// and decides what to propose. With projects whose sites have changed, it
// retakes only their pictures and opens one issue and one pull request that
// closes it; with none, or while an earlier picture pull request is still
// open, it creates nothing. It never commits to main: the owner merges.
// Walkthrough films whose start page has changed are only listed in the
// issue, with the command to record them again; with only films changed,
// the issue comes alone. A film an open film-only issue already asks for
// is left out of every new issue and pull request.
//
// The order guards against half-done runs: the retaken pictures are
// compared once more with today's (the retake is a third shot), the branch
// is pushed before the issue exists, and the issue is closed again when the
// pull request cannot be opened.
//
// It reaches GitHub, git and the browser only through the adapters it is
// given: scripts/propose-pictures.mts gives it the real ones (or, with
// --dry-run, ones that only print), the tests made-up ones.
import type { Project } from "../src/data/projects.ts";
import type { PictureCheckReport } from "./picture-check-report.mts";
import { changedShare } from "./picture-difference.mts";

/** Every branch the monthly picture check opens starts with this. */
export const PICTURE_BRANCH_PREFIX = "pictures/";

/** The label the monthly issue gets: a person reviews the pull request. */
export const PICTURE_ISSUE_LABEL = "ready-for-human";

export type OpenPullRequest = {
  number: number;
  headRefName: string;
  url: string;
};

/**
 * Every issue that asks only for walkthrough films to be recorded again
 * starts its title with this: an open one is how the run knows not to ask
 * again.
 */
export const FILM_ISSUE_TITLE_PREFIX = "Record the walkthrough film";

export type OpenIssue = {
  number: number;
  title: string;
  url: string;
  body: string;
};

/**
 * The hidden line a film-only issue's body ends with, naming its films by
 * slug: `<!-- picture-check-films: fcvaxjo-reborn shanasheel -->`. The
 * title names projects, which can be renamed; the slugs stay.
 */
const FILM_MARKER = /<!-- picture-check-films:([^>]*?)-->/;

function filmMarker(slugs: string[]) {
  return `<!-- picture-check-films: ${slugs.join(" ")} -->`;
}

/**
 * The slugs a film-only issue names, or undefined for one without the
 * marker (written by hand, or before the marker): it counts as asking for
 * every film.
 */
function filmsOf(issue: OpenIssue) {
  const marker = issue.body?.match(FILM_MARKER);
  return marker ? marker[1].trim().split(/\s+/).filter(Boolean) : undefined;
}

/** What the run asks of GitHub. */
export type PictureGitHub = {
  openPullRequests(): Promise<OpenPullRequest[]>;
  openIssues(): Promise<OpenIssue[]>;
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
  /** Closes an issue, with a comment saying why */
  closeIssue(issue: number, comment: string): Promise<void>;
};

/** What the run asks of the repository it runs in, checked out at main. */
export type PictureGit = {
  /** The commit main is at: the "before" pictures are linked there */
  baseSha(): Promise<string>;
  /** The files the retake changed, relative to the repository's root */
  changedFiles(): Promise<string[]>;
  /** A file as it is at main's commit (HEAD) */
  committedFile(path: string): Promise<Buffer>;
  /** A file as it is in the working tree, after the retake */
  workingFile(path: string): Promise<Buffer>;
  /** Puts these files back as they are at main's commit */
  restore(files: string[]): Promise<void>;
  /** Whether origin already has a branch of this name */
  branchExists(branch: string): Promise<boolean>;
  /**
   * Commits only these files on a new branch, pushes it, returns the
   * commit
   */
  commitAndPush(
    branch: string,
    message: string,
    files: string[],
  ): Promise<string>;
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
  /**
   * The share of changed pixels between two pictures; defaults to the
   * picture check's own (scripts/picture-difference.mts)
   */
  changedShare?: (before: Buffer, after: Buffer) => Promise<number>;
  /** Where the outcome is printed; defaults to the real console */
  console?: Pick<Console, "log">;
};

export type Proposal =
  | { created: false; reason: string }
  | { created: true; issue: number; pullRequest?: string };

/**
 * Reads the report and proposes new pictures, or explains why not. Films
 * whose start page has changed are listed in the same issue, with the
 * command to record them again; with only films changed, the issue comes
 * alone, without a pull request, unless such an issue is still open.
 */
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
  const changedFilms = report.films.flatMap((checked) =>
    checked.status === "changed"
      ? [
          {
            slug: checked.slug,
            name:
              options.projects.find((project) => project.slug === checked.slug)
                ?.name ?? checked.slug,
            share: checked.changedShare,
          },
        ]
      : [],
  );
  if (changed.length === 0 && changedFilms.length === 0) {
    return nothing("No project's site has changed its look.");
  }

  // A film an open film-only issue already asks for is not asked for again,
  // in a film-only issue or in a picture proposal.
  const filmIssues =
    changedFilms.length > 0
      ? (await github.openIssues()).filter((issue) =>
          issue.title.startsWith(FILM_ISSUE_TITLE_PREFIX),
        )
      : [];
  const films = changedFilms.filter(
    ({ slug }) => !filmIssues.some((issue) => filmsOf(issue)?.includes(slug) ?? true),
  );
  if (changed.length === 0 && films.length === 0) {
    return nothing(
      `An issue about walkthrough films is still open: ${filmIssues[0].url}`,
    );
  }

  let files: string[] = [];
  const proposed: PictureProposal["projects"] = [];
  if (changed.length > 0) {
    await options.retake(changed.map((checked) => checked.slug));
    // A site that answered the check may not answer the retake, and the
    // retake is a third shot that may have caught the site looking as it
    // does in today's picture: only the projects whose retaken main picture
    // still differs from today's by the threshold are proposed.
    files = await options.git.changedFiles();
    const compare = options.changedShare ?? changedShare;
    for (const checked of changed) {
      const project = options.projects.find(
        (candidate) => candidate.slug === checked.slug,
      );
      if (!project || !files.includes(checked.picture)) continue;
      const share = await compare(
        await options.git.committedFile(checked.picture),
        await options.git.workingFile(checked.picture),
      );
      if (share >= report.threshold) {
        proposed.push({ project, picture: checked.picture, share: checked.changedShare });
      }
    }
    const putBack = files.filter((file) =>
      changed.some(
        (checked) =>
          isPictureOf(file, checked.slug) &&
          !proposed.some(({ project }) => project.slug === checked.slug),
      ),
    );
    if (putBack.length > 0) await options.git.restore(putBack);
  }
  if (proposed.length === 0 && films.length === 0) {
    return nothing("The retake changed no picture.");
  }

  const failed = [
    ...report.projects.flatMap((checked) =>
      checked.status === "failed" ? [checked] : [],
    ),
    ...report.films.flatMap((checked) =>
      checked.status === "failed"
        ? [{ slug: `${checked.slug} (walkthrough film)`, reason: checked.reason }]
        : [],
    ),
  ];
  const proposal: PictureProposal = {
    checkedAt: report.checkedAt,
    threshold: report.threshold,
    tolerance: report.tolerance,
    projects: proposed,
    films,
    failed,
    files: files.filter((file) =>
      proposed.some(({ project }) => isPictureOf(file, project.slug)),
    ),
  };

  if (proposed.length === 0) {
    const issue = await github.createIssue({
      ...monthlyIssue(proposal),
      labels: [PICTURE_ISSUE_LABEL],
    });
    console.log(`Opened issue #${issue} (walkthrough films only)`);
    return { created: true, issue };
  }

  // The branch is pushed before the issue exists, so a push that fails
  // leaves no issue behind for the next run to repeat.
  const baseSha = await options.git.baseSha();
  const branch = await freeBranch(options.git, report.checkedAt);
  const headSha = await options.git.commitAndPush(
    branch,
    commitMessage(proposal),
    proposal.files,
  );
  const issue = await github.createIssue({
    ...monthlyIssue(proposal),
    labels: [PICTURE_ISSUE_LABEL],
  });
  let pullRequest: string;
  try {
    pullRequest = await github.createPullRequest({
      ...picturePullRequest(proposal, {
        issue,
        repository: options.repository,
        baseSha,
        headSha,
      }),
      head: branch,
      base: "main",
    });
  } catch (error) {
    await github.closeIssue(
      issue,
      `The monthly picture check could not open the pull request for this issue, so it is closed again. The new pictures are on the branch \`${branch}\`; next month's check tries again.`,
    );
    throw error;
  }
  console.log(`Opened issue #${issue} and ${pullRequest}`);
  return { created: true, issue, pullRequest };
}

/**
 * The first branch name not on origin yet: pictures/2026-12-01, then
 * pictures/2026-12-01-2 and on, for a second run on the same day.
 */
async function freeBranch(git: PictureGit, checkedAt: string) {
  const first = pictureBranch(checkedAt);
  for (let count = 1; count <= 50; count++) {
    const branch = count === 1 ? first : `${first}-${count}`;
    if (!(await git.branchExists(branch))) return branch;
  }
  throw new Error(`Every branch from ${first} to ${first}-50 is taken.`);
}

/** What the monthly check proposes, as the issue and pull request tell it. */
export type PictureProposal = {
  checkedAt: string;
  threshold: number;
  tolerance: number;
  /** The projects whose new pictures are proposed, in the data's order */
  projects: { project: Project; picture: string; share: number }[];
  /**
   * The walkthrough films whose start page has changed: a person records
   * them again. `name` is the project's
   */
  films: { slug: string; name: string; share: number }[];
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

/** The names of the films' projects, as `names` gives the projects'. */
function filmNames(proposal: PictureProposal) {
  const all = proposal.films.map(({ name }) => name);
  return all.length > 3 ? `${all.length} projects` : list(all);
}

/**
 * The issue: what changed and what is left for a person to do. With new
 * pictures, a pull request closes it; with only films, a person records
 * them and closes it.
 */
export function monthlyIssue(proposal: PictureProposal) {
  const pictures = proposal.projects.length > 0;
  const films = proposal.films.length > 0;
  const oneFilm = proposal.films.length === 1;
  const title = pictures
    ? `Update the pictures of ${names(proposal)}: their sites have changed`
    : `${FILM_ISSUE_TITLE_PREFIX}${oneFilm ? "" : "s"} of ${filmNames(proposal)} again: ${oneFilm ? "its site has" : "their sites have"} changed`;
  const where = pictures
    ? "on the pull request's branch, before it is merged"
    : "on a branch for this issue";
  const lines = ["## What to build", ""];
  if (pictures) {
    lines.push(
      `The monthly picture check of ${day(proposal.checkedAt)} found that the live sites of ${list(proposal.projects.map(({ project }) => project.name))} no longer look like their pictures on the portfolio. A pull request with new pictures, taken from the live sites, closes this issue. Look at the new pictures, read the texts the pull request lists for each project, rewrite what no longer fits on the pull request's branch, and merge it.`,
      "",
    );
  }
  if (films) {
    lines.push(
      `${pictures ? "The same check" : `The monthly picture check of ${day(proposal.checkedAt)}`} found that the start page of ${list(proposal.films.map(({ name }) => name))} no longer looks like the first picture of ${oneFilm ? "its walkthrough film" : "their walkthrough films"}. A film is never recorded automatically: record ${oneFilm ? "it" : "each one"} again with the command below, ${where}, look at the film, and commit it together with \`src/data/walkthroughs.json\`.`,
      "",
    );
  }
  lines.push("## Background", "");
  if (pictures) {
    lines.push(
      "Every project with a live site has a main picture and two previews: screenshots of the customer's site. They go stale when the site changes. Once a month a workflow shoots each site twice and compares the shots with today's main picture; a project counts as changed when both shots differ by at least the threshold. Texts are never rewritten automatically.",
      "",
    );
  }
  if (films) {
    lines.push(
      "A walkthrough film shows a visit to a project's live site, with a drawn pointer. Once a month the picture check's workflow also shoots the start page as the film's first picture shows it and compares the two; a film counts as changed when two shots in a row differ by at least the film threshold. Recording is heavy and needs checking by eye (README, \"Record a new walkthrough\"), so the check only points the film out.",
      "",
    );
  }
  lines.push(
    "## Tasks",
    "",
    ...proposal.projects.map(
      ({ project, share }) =>
        `- [ ] ${project.name}: look at the new pictures (${percent(share)} of the main picture changed) and read its texts again.`,
    ),
    ...proposal.films.map(
      ({ slug, name, share }) =>
        `- [ ] ${name}: record the walkthrough film again with \`npm run record:walkthrough -- ${slug}\` (${percent(share)} of its first picture changed).`,
    ),
    pictures
      ? "- [ ] Merge the pull request. Hostinger publishes the new pictures then."
      : "- [ ] Merge the new film in a pull request. Hostinger publishes it then.",
  );
  if (proposal.failed.length > 0) {
    lines.push(
      "",
      "> [!NOTE]",
      "> These sites could not be checked this month. Their pictures and films stay as they are; next month's check tries again.",
      ">",
      ...proposal.failed.map(({ slug, reason }) => `> - \`${slug}\`: ${reason}`),
    );
  }
  if (!pictures) {
    lines.push("", filmMarker(proposal.films.map(({ slug }) => slug)));
  }
  return { title, body: `${lines.join("\n")}\n` };
}

function commitMessage(proposal: PictureProposal) {
  return [
    `Show how ${names(proposal)} look today in their pictures`,
    "",
    `The monthly picture check of ${day(proposal.checkedAt)} found that their live sites have changed. The main picture and both previews are retaken with npm run refresh:pictures; the texts are not touched.`,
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
  ];
  if (proposal.films.length > 0) {
    const one = proposal.films.length === 1;
    lines.push(
      "> [!IMPORTANT]",
      `> The walkthrough ${one ? "film" : "films"} of ${list(proposal.films.map(({ name }) => name))} no longer ${one ? "matches its" : "match their"} live ${one ? "site" : "sites"} either. Films are never recorded automatically: record ${one ? "it" : "them"} on this branch before merging, so the issue is done when it closes.`,
      ">",
      ...proposal.films.map(
        ({ slug, name }) =>
          `> - ${name}: \`npm run record:walkthrough -- ${slug}\``,
      ),
      "",
    );
  }
  lines.push(
    "## Why",
    "",
    "The portfolio shows each project with a screenshot of its live site: a main picture, which is also the first picture on the project's own page, and a smaller preview in the project list. The customers keep working on their sites, so these screenshots slowly stop matching what a visitor finds when they click through.",
    "",
    `Once a month a workflow shoots every live site and compares the new shot with today's main picture. ${several ? "These sites have" : "This site has"} changed by more than the threshold on two shots in a row, so it is not a passing banner or a slideshow caught mid-turn.`,
    "",
    "## What changes",
    "",
  );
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

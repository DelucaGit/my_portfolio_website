import { ENDED_PORT } from "./ports";
import { featuredProject, homeProjects, viewOf, type Project } from "./site";

/**
 * A second copy of the site, built only for the tests, in which two
 * customers have closed their sites. No real project has ended, so the
 * normal build cannot show that state.
 *
 * `build-test-sites.ts` builds it into out-ended/ before the tests start and
 * the suite serves it on its own port. It is the real site built by the real
 * `next build`, with these inputs changed:
 *  - one project is marked as ended by hand: the scenario's `endedProject`
 *    gives it `siteStatus: "ended"`, as if the line were in
 *    src/data/projects.ts, and
 *  - the link check's result file (`siteCheckFile`) says another project's
 *    site is gone and that a third could not be reached, and
 *  - when the featured project has no live site (an app, for example), the
 *    scenario's `featuredProject` features the project marked as ended
 *    instead, so the featured card still shows the button.
 */
export const ENDED_SITE = `http://127.0.0.1:${ENDED_PORT}`;

function pick(projects: Project[], part: string): Project {
  const project = projects[0];
  if (!project) throw new Error(`ended-site: no project to play "${part}"`);
  return project;
}

/**
 * The cast: which project plays which part. Read from the project layer, so the
 * tests follow when the featured project or the order changes.
 */
export function endedCast() {
  const isLive = (project: Project) => viewOf(project).site.state === "live";
  const markedEnded = pick(
    [featuredProject(), ...homeProjects()].filter(isLive),
    "marked as ended",
  );
  const others = homeProjects().filter(
    (project) => isLive(project) && project.siteUrl !== markedEnded.siteUrl,
  );
  return {
    /**
     * Marked as ended by hand, and the featured project of the copy, so the
     * card shows it: the featured project itself when it has a live site,
     * otherwise the newest project that has one.
     */
    markedEnded,
    /** The link check found its site gone. In the start page's split view. */
    foundEnded: pick(others, "found ended"),
    /** The link check could not reach its site: the button must stay. */
    unreachable: pick(others.slice(1), "unreachable"),
    /** Nothing has happened to its site. */
    untouched: pick(others.slice(2), "untouched"),
  };
}

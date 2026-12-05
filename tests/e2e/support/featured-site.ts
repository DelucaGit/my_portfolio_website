import { newProject } from "./new-project";
import { FEATURED_PORT } from "./ports";
import {
  HOME_LIST_LENGTH,
  allProjects,
  homeProjects,
  viewOf,
  type Project,
} from "./site";

/**
 * A third copy of the site, built only for the tests, in which another
 * project is the featured one. It shows what happens when the one line
 * `featuredProject` in src/data/site.ts is changed.
 *
 * `build-test-sites.ts` builds it into out-featured/ before the tests start
 * and the suite serves it on its own port. It is the real site built by the
 * real `next build`; the test scenario's `featuredProject` stands in for the
 * changed line (see `TestScenario` in src/lib/build-inputs.ts).
 */
export const FEATURED_SITE = `http://127.0.0.1:${FEATURED_PORT}`;

/**
 * The project that is featured in that copy: the newest other project
 * without a recorded walkthrough, so the copy also shows what the card looks
 * like without a film.
 */
export function otherFeaturedProject(): Project {
  const other = homeProjects().find(
    (project) => !viewOf(project).walkthrough,
  );
  if (!other) throw new Error("featured-site: every project has a walkthrough");
  return other;
}

/**
 * The projects the start page of that copy lists under the featured one:
 * newest first (the new project first of all), without the new featured
 * project, as many as `homeProjectCount` in src/data/site.ts leaves room for.
 * Worked out here from the scenario and the whole list, not by the site's
 * own helper.
 */
export function homeProjectsWhenChanged(): Project[] {
  const other = otherFeaturedProject();
  return [newProject(), ...allProjects()]
    .filter((project) => project.slug !== other.slug)
    .slice(0, HOME_LIST_LENGTH);
}

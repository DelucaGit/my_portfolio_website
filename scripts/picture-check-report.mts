/**
 * The format of the picture check's report, picture-check.json. This is the
 * one definition: scripts/project-pictures.mts builds it,
 * scripts/refresh-pictures.mts writes it (npm run refresh:pictures --
 * --check), and scripts/monthly-pictures.mts reads it to know which
 * projects to retake and which walkthrough films to ask a person to record
 * again.
 *
 * Only types live here.
 */

/**
 * What the check found for one project:
 *  - "changed": the share of changed pixels in its main picture reaches the
 *    threshold, on two shots in a row; its pictures are worth retaking.
 *  - "unchanged": the share stays under the threshold.
 *  - "skipped": the project is not checked, by design (no live site, an
 *    ended site, no main picture, no capture recipe).
 *  - "failed": it should have been checked but could not be (the site
 *    could not be shot, today's main picture could not be read).
 */
export type CheckedProject =
  | {
      slug: string;
      status: "changed" | "unchanged";
      /** Today's main picture, relative to the repository's root */
      picture: string;
      /**
       * The share of the main picture's pixels that changed, 0 to 1. When
       * the first shot reached the threshold a second one was taken, and
       * this is the lower of the two.
       */
      changedShare: number;
      /** The share from which a project counts as changed, 0 to 1 */
      threshold: number;
    }
  | { slug: string; status: "skipped" | "failed"; reason: string };

/**
 * What the check found for one walkthrough film, by the project's slug:
 *  - "changed": the project's start page differs from the film's still
 *    picture (its first frame) by at least the film threshold, on two shots
 *    in a row; the film is worth recording again, by hand.
 *  - "unchanged": the share stays under the film threshold.
 *  - "skipped": the film is not checked, by design (its project is not in
 *    the project list, has no live site, or its site has ended).
 *  - "failed": it should have been checked but could not be (the site
 *    could not be shot, the still picture could not be read).
 */
export type CheckedFilm =
  | {
      slug: string;
      status: "changed" | "unchanged";
      /** The film's still picture, relative to the repository's root */
      still: string;
      /** The share of the still's pixels that changed, 0 to 1; the lower of two shots when there were two */
      changedShare: number;
      /** The share from which a film counts as changed, 0 to 1 */
      threshold: number;
    }
  | { slug: string; status: "skipped" | "failed"; reason: string };

/** The whole file. */
export type PictureCheckReport = {
  /** When the check ran, as an ISO date */
  checkedAt: string;
  /** The share of changed pixels from which a project counts as changed */
  threshold: number;
  /** The share of changed pixels from which a film counts as changed */
  filmThreshold: number;
  /** How far a pixel's colour may move (0-255) and still count as the same */
  tolerance: number;
  /** One entry for each project checked, in the data's order */
  projects: CheckedProject[];
  /** One entry for each walkthrough film checked, in src/data/walkthroughs.json's order */
  films: CheckedFilm[];
};

import { FEATURED_SITE } from "./featured-site";
import { NEW_PROJECT_REPOSITORY } from "./new-project";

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

export const SWITCHED_ON_REPOSITORY = "DelucaGit/UniClean-Website";
export const SWITCHED_OFF_REPOSITORY = "DelucaGit/sabaah-al-wuruud";

export const fixedBuildLog: Record<string, FixedMerge[]> = {
  [SWITCHED_ON_REPOSITORY]: [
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
  ],
  [NEW_PROJECT_REPOSITORY]: [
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
  ],
  [SWITCHED_OFF_REPOSITORY]: [
    {
      number: 2,
      mergedAt: "2026-10-01T10:00:00Z",
      line: "Den här raden får aldrig synas",
      fromTitle: false,
    },
  ],
};

export const shownDates = ["28 sep", "4 okt", "12 nov"];

export const pullRequestHref = (repository: string, number: number) =>
  `https://github.com/${repository}/pull/${number}`;

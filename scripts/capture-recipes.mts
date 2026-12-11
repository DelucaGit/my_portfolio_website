// The capture recipes: how each project's pictures are taken from its live
// site (npm run refresh:pictures). One entry per project, by slug; what each
// field means is told in `CaptureRecipe` in scripts/project-pictures.mts.
//
// Each recipe gives the main picture at the size it has today, and the
// previews are cut from the same shot. The window was chosen so the shot is
// framed the way today's picture is: most main pictures are a plain shot of
// the window; the 1024 px wide ones are a wider window made smaller; TakKoll's
// was taken on a sharp screen.
//
// A project with a live site but no recipe keeps its pictures as they are.
// Two do so on purpose, see KEPT_AS_THEY_ARE.
import type { CaptureRecipe } from "./project-pictures.mts";

export const CAPTURE_RECIPES: Record<string, CaptureRecipe> = {
  "zenith-kampsport": {
    window: { width: 1440, height: 900 },
    main: { width: 1440, height: 900 },
    hide: [
      // The cookie question at the bottom
      "div.fixed.bottom-6",
    ],
  },
  "fcvaxjo-reborn": {
    // A little way down the start page: the club's numbers and the news.
    window: { width: 1440, height: 900 },
    scrollY: 135,
    main: { width: 1440, height: 900 },
  },
  takkoll: {
    window: { width: 1665, height: 876 },
    scale: 1.5,
    main: { width: 2497, height: 1313 },
  },
  bilservicekoll: {
    window: { width: 1440, height: 678 },
    main: { width: 1024, height: 482 },
  },
  stadkoll: {
    window: { width: 1920, height: 971 },
    main: { width: 1920, height: 971 },
  },
  brandsakerhetskoll: {
    window: { width: 1920, height: 986 },
    main: { width: 1920, height: 986 },
  },
  scooterkoll: {
    window: { width: 1920, height: 984 },
    main: { width: 1920, height: 984 },
  },
  halimapearl: {
    window: { width: 1920, height: 690 },
    main: { width: 1920, height: 690 },
  },
  ventilationskoll: {
    window: { width: 1920, height: 855 },
    main: { width: 1920, height: 855 },
  },
  "premium-honey-blends": {
    window: { width: 1440, height: 621 },
    main: { width: 1024, height: 441 },
  },
  shanasheel: {
    window: { width: 1890, height: 786 },
    main: { width: 1890, height: 786 },
  },
};

/**
 * Projects with a live site whose pictures a plain shot cannot give again.
 * They have no recipe and are reported as kept.
 */
export const KEPT_AS_THEY_ARE: readonly string[] = [
  // Shares https://fcvaxjo.se with fcvaxjo-reborn: its pictures show the
  // club's old site, which is gone.
  "fcvaxjo",
  // Its main picture is a designed mockup (a browser and a phone), not a
  // screenshot.
  "uniclean-partners",
];

import { useSyncExternalStore } from "react";

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";
/** The browser's name for "the visitor is saving data", on `navigator.connection`. */
const SAVE_DATA = "saveData";

/** Something that plays by itself starts when this much of it is on screen. */
export const VISIBLE_SHARE = 1 / 3;

/** Motion is welcome and the visitor is not saving data. Browser only. */
export function motionWelcome(): boolean {
  const connection = (
    navigator as Navigator & { connection?: { [SAVE_DATA]?: boolean } }
  ).connection;
  return !window.matchMedia(REDUCED_MOTION).matches && !connection?.[SAVE_DATA];
}

/**
 * `motionWelcome()` as an expression for a script in the HTML, which runs
 * before the page has woken up and so cannot call the function. Built from
 * the same constants; the two must ask the same thing.
 */
export const MOTION_WELCOME_EXPRESSION = `!matchMedia(${JSON.stringify(REDUCED_MOTION)}).matches&&!(navigator.connection&&navigator.connection.${SAVE_DATA})`;

function subscribeToMotion(onChange: () => void) {
  const query = window.matchMedia(REDUCED_MOTION);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

/**
 * Whether something may play by itself: the visitor has not asked for reduced
 * motion and is not saving data. Follows the setting while the page is open.
 * On the server, and until the page has woken up, the answer is yes.
 */
export function useMotionWelcome(): boolean {
  return useSyncExternalStore(subscribeToMotion, motionWelcome, () => true);
}

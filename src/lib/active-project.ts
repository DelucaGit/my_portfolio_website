/**
 * Which project is active in the split view. Every rule lives here, without
 * the DOM or React: the split view measures the page, tells the tracker what
 * the visitor did and shows the project it answers with.
 *
 * Two rules, and they never alternate:
 *
 * - Scroll: the project that crosses the scroll line is active. Near the top
 *   and the bottom of the page the line cannot reach the first and the last
 *   project, so there it slides towards them.
 * - Point: a pointer that really moves over a name, or keyboard focus on a
 *   name, takes over until the page has scrolled a bit further. The scroll
 *   decides again only after that, and the pointer only after it has moved.
 *   Focus on one of the window's buttons holds the project the window shows
 *   in the same way: a button never changes project under the visitor.
 *
 * While the focus is on a name or a button, only scrolling the visitor does
 * after the focus moved counts as "scrolled a bit further". The jump the
 * browser makes to show what got focus does not, and neither does a smooth
 * scroll that was still gliding when the focus moved.
 *
 * All positions are in CSS pixels. Positions on the page (`listTop`,
 * `nameTops`) are measured from the top of the document, not the window.
 */

/** The scroll line: the project that crosses this share of the window height is active. */
export const SCROLL_LINE = 0.45;
/** How far the line stays from the ends of the list when it slides towards them (px). */
export const LINE_INSET = 48;
/** After pointing, the page has to scroll this far before the scroll decides again (px). */
export const SCROLL_TAKES_OVER = 48;
/** After scrolling, the pointer has to move this far before it decides again (px). */
export const POINTER_TAKES_OVER = 6;
/** The keys that scroll the page when nothing else takes them. */
const SCROLL_KEYS = new Set([
  "ArrowUp",
  "ArrowDown",
  "PageUp",
  "PageDown",
  "Home",
  "End",
  " ",
]);

/** The page as the split view measures it, at one moment. */
export type SplitViewPage = {
  /** How far the page is scrolled (`window.scrollY`). */
  scrolled: number;
  /** The window's height (`window.innerHeight`). */
  height: number;
  /** How far the page can scroll at most. */
  end: number;
  /** The top and the bottom of the list of names, on the page. */
  listTop: number;
  listBottom: number;
  /** The top of each name, on the page, in the order of the list. */
  nameTops: readonly number[];
};

/** The project whose name crosses the scroll line. */
export function projectAtScrollLine(page: SplitViewPage): number {
  const { scrolled, height, end, listTop, listBottom, nameTops } = page;
  const line = height * SCROLL_LINE;
  const reach = Math.min(line, end / 2) || 1;
  const atTop = Math.min(line, listTop + LINE_INSET);
  const atEnd = Math.max(line, listBottom - LINE_INSET - end);
  let offset = line;
  if (scrolled < reach) {
    offset = atTop + (line - atTop) * (scrolled / reach);
  } else if (end - scrolled < reach) {
    offset = atEnd + (line - atEnd) * ((end - scrolled) / reach);
  }
  let index = 0;
  nameTops.forEach((top, n) => {
    if (top - scrolled <= offset) index = n;
  });
  return index;
}

/**
 * Follows the visitor through the split view. Every call tells it one thing
 * that happened and returns the active project after it; `active` holds the
 * same. The first project is active until something says otherwise.
 */
export type ActiveProjectTracker = {
  readonly active: number;
  /**
   * The page moved, or may have: a scroll, a new window size, the page
   * finished loading. `focusHeld` is true while the focus is in the list or
   * in the window.
   */
  scroll(page: SplitViewPage, focusHeld: boolean): number;
  /**
   * The visitor starts scrolling: the wheel, a finger, a press of the
   * pointer. `scrolled` is where the page is now.
   */
  scrollInput(scrolled: number): number;
  /**
   * A key was pressed anywhere on the page. `taken` is true when something
   * already handled it (the list's arrows, Home and End move the focus and
   * scroll nothing).
   */
  key(key: string, taken: boolean, scrolled: number): number;
  /** The pointer moved over the name of project `index`, at (`x`, `y`) in the window. */
  pointerMove(
    index: number,
    pointer: { x: number; y: number; type: string },
    scrolled: number,
  ): number;
  /** The focus moved to the name of project `index`. */
  focusName(index: number, scrolled: number): number;
  /** The focus moved to one of the window's buttons. */
  focusWindow(scrolled: number): number;
};

export function createActiveProjectTracker(): ActiveProjectTracker {
  let active = 0;
  let mode: "scroll" | "point" = "scroll";
  /** Where the page was when pointing took over. */
  let lockedAt = 0;
  /**
   * Focus took over, and the visitor has not scrolled since: `lockedAt`
   * follows the page wherever it goes.
   */
  let following = false;
  /** Where the pointer was first seen since the last scroll. */
  let anchor: [number, number] | null = null;

  const holdForFocus = (scrolled: number) => {
    mode = "point";
    following = true;
    lockedAt = scrolled;
  };

  const scrollInput = (scrolled: number) => {
    if (following) {
      following = false;
      lockedAt = scrolled;
    }
    return active;
  };

  return {
    get active() {
      return active;
    },

    scroll(page, focusHeld) {
      if (mode === "point") {
        // Focus that has moved on, out of the list and the window, holds
        // nothing: the page's next jump is measured like any other scroll.
        if (following && focusHeld) lockedAt = page.scrolled;
        if (Math.abs(page.scrolled - lockedAt) < SCROLL_TAKES_OVER) {
          return active;
        }
      }
      mode = "scroll";
      anchor = null;
      active = projectAtScrollLine(page);
      return active;
    },

    scrollInput,

    key(key, taken, scrolled) {
      return SCROLL_KEYS.has(key) && !taken ? scrollInput(scrolled) : active;
    },

    // A name that scrolls in under a resting pointer has not been pointed at:
    // the pointer has to move first.
    pointerMove(index, { x, y, type }, scrolled) {
      if (type === "touch") return active;
      if (mode === "scroll") {
        if (!anchor) {
          anchor = [x, y];
          return active;
        }
        const moved = Math.abs(x - anchor[0]) + Math.abs(y - anchor[1]);
        if (moved < POINTER_TAKES_OVER) return active;
      }
      mode = "point";
      following = false;
      lockedAt = scrolled;
      active = index;
      return active;
    },

    focusName(index, scrolled) {
      holdForFocus(scrolled);
      active = index;
      return active;
    },

    // The project the window shows stays.
    focusWindow(scrolled) {
      holdForFocus(scrolled);
      return active;
    },
  };
}

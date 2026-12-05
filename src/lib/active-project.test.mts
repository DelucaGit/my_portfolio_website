import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createActiveProjectTracker,
  projectAtScrollLine,
  type SplitViewPage,
} from "./active-project.ts";

/**
 * The split view's rules for the active project, told as what a visitor
 * does. The page is made up: a window 720 px high (the scroll line at
 * 324 px), nine names 104 px apart, one line each.
 */

const HEIGHT = 720;
const LINE = 324;
const NAME_STEP = 104;
const PROJECTS = 9;

const namesFrom = (listTop: number) =>
  Array.from({ length: PROJECTS }, (_, n) => listTop + n * NAME_STEP);

/** A long page with the list in the middle, far from both ends. */
const LIST_TOP = 1000;
const middlePage = (scrolled: number): SplitViewPage => ({
  scrolled,
  height: HEIGHT,
  end: 3000,
  listTop: LIST_TOP,
  listBottom: LIST_TOP + PROJECTS * NAME_STEP,
  nameTops: namesFrom(LIST_TOP),
});

/** Where the page is scrolled when project `index` has just crossed the scroll line. */
const scrolledTo = (index: number) => LIST_TOP + index * NAME_STEP - LINE + 10;

/** A visitor on the middle page, already scrolled to project `index`. */
function visitorAt(index: number) {
  const tracker = createActiveProjectTracker();
  const scroll = (to: number, focusHeld = false) =>
    tracker.scroll(middlePage(to), focusHeld);
  /** The visitor turns the wheel from `from` and the page glides to `to`. */
  const wheel = (from: number, to: number, focusHeld = false) => {
    tracker.scrollInput(from);
    return scroll(to, focusHeld);
  };
  scroll(scrolledTo(index));
  assert.equal(tracker.active, index, "the scroll did not reach the project");
  return { tracker, scroll, wheel };
}

const mouse = (x: number, y: number) => ({ x, y, type: "mouse" });

test("the scroll line", async (t) => {
  await t.test("the project whose name has crossed the line is active", () => {
    assert.equal(projectAtScrollLine(middlePage(scrolledTo(3))), 3);
    assert.equal(projectAtScrollLine(middlePage(scrolledTo(3) - 20)), 2);
  });

  await t.test(
    "on a page that starts and ends close to the list, every project is reached, the first and the last too",
    () => {
      // The list starts 100 px down the page, and the page can scroll only
      // 150 px past the last name: the line alone would start on the second
      // project and never get past the seventh.
      const listTop = 100;
      const nameTops = namesFrom(listTop);
      const end = nameTops.at(-1)! - 150;
      const reached: number[] = [];
      for (let scrolled = 0; scrolled <= end; scrolled++) {
        const index = projectAtScrollLine({
          scrolled,
          height: HEIGHT,
          end,
          listTop,
          listBottom: listTop + PROJECTS * NAME_STEP,
          nameTops,
        });
        if (reached.at(-1) !== index) reached.push(index);
      }
      assert.deepEqual(reached, [0, 1, 2, 3, 4, 5, 6, 7, 8]);
    },
  );
});

test("scrolling", async (t) => {
  await t.test("the first project is active before anything happens", () => {
    assert.equal(createActiveProjectTracker().active, 0);
  });

  await t.test("the active project follows the scroll", () => {
    const { scroll } = visitorAt(0);
    assert.equal(scroll(scrolledTo(4)), 4);
    assert.equal(scroll(scrolledTo(2)), 2);
  });
});

test("pointing", async (t) => {
  await t.test("a pointer that moves over a name takes over", () => {
    const { tracker } = visitorAt(4);
    tracker.pointerMove(1, mouse(100, 200), scrolledTo(4));
    assert.equal(tracker.pointerMove(1, mouse(140, 200), scrolledTo(4)), 1);
  });

  await t.test(
    "after pointing, a short scroll changes nothing and a longer one hands the choice back",
    () => {
      const { tracker, wheel } = visitorAt(4);
      const at = scrolledTo(4);
      tracker.pointerMove(1, mouse(100, 200), at);
      tracker.pointerMove(1, mouse(140, 200), at);

      assert.equal(wheel(at, at + 30), 1);
      assert.equal(wheel(at + 30, scrolledTo(5)), 5);
    },
  );

  await t.test(
    "a name that scrolls in under a resting pointer is not pointed at; the pointer has to move first",
    () => {
      const { tracker, scroll } = visitorAt(1);
      tracker.pointerMove(3, mouse(100, 400), scrolledTo(1));

      // The page scrolls, other names pass under the pointer.
      scroll(scrolledTo(4));
      assert.equal(tracker.pointerMove(6, mouse(100, 400), scrolledTo(4)), 4);
      // A twitch is not pointing either.
      assert.equal(tracker.pointerMove(6, mouse(102, 401), scrolledTo(4)), 4);
      assert.equal(tracker.pointerMove(6, mouse(103, 401), scrolledTo(4)), 4);
      // Moving it for real is.
      assert.equal(tracker.pointerMove(6, mouse(160, 400), scrolledTo(4)), 6);
    },
  );

  await t.test("a finger on a name does not point at it", () => {
    const { tracker } = visitorAt(4);
    const finger = (x: number) => ({ x, y: 200, type: "touch" });
    tracker.pointerMove(1, finger(100), scrolledTo(4));
    assert.equal(tracker.pointerMove(1, finger(200), scrolledTo(4)), 4);
  });

  await t.test(
    "once the scroll has taken back the choice, a pointer that moved before has to move again",
    () => {
      const { tracker, wheel } = visitorAt(4);
      const at = scrolledTo(4);
      tracker.pointerMove(1, mouse(100, 200), at);
      tracker.pointerMove(1, mouse(140, 200), at);
      wheel(at, scrolledTo(6));

      assert.equal(tracker.pointerMove(2, mouse(140, 200), scrolledTo(6)), 6);
      assert.equal(tracker.pointerMove(2, mouse(200, 200), scrolledTo(6)), 2);
    },
  );
});

test("keyboard focus", async (t) => {
  await t.test(
    "focus on a name makes it active, also when the browser jumps the page to show it",
    () => {
      const { tracker, scroll } = visitorAt(0);
      assert.equal(tracker.focusName(5, scrolledTo(0)), 5);
      // The browser scrolls the name into view, far past other projects.
      assert.equal(scroll(scrolledTo(1), true), 5);
      assert.equal(scroll(scrolledTo(8), true), 5);
    },
  );

  await t.test(
    "focus on the window's button holds the project it shows, also through the browser's jump",
    () => {
      const { tracker, scroll, wheel } = visitorAt(0);
      const at = scrolledTo(2);
      tracker.focusName(2, scrolledTo(0));
      scroll(at, true);
      // A nudge of the wheel, too small to hand the choice back.
      assert.equal(wheel(at, at + 20, true), 2);

      // Tab to the window's button: the browser jumps to show it.
      assert.equal(tracker.focusWindow(at + 20), 2);
      assert.equal(scroll(scrolledTo(5), true), 2);
      // Shift+Tab back to the name: still the same project.
      assert.equal(tracker.focusName(2, scrolledTo(5)), 2);
      assert.equal(scroll(at, true), 2);
    },
  );

  await t.test(
    "a smooth scroll that still glides when the focus moves does not change the project behind the focus",
    () => {
      const { tracker, scroll } = visitorAt(0);
      // The visitor turns the wheel and presses Tab while the page glides.
      tracker.scrollInput(scrolledTo(0));
      scroll(scrolledTo(2));
      assert.equal(tracker.focusName(2, scrolledTo(2)), 2);
      // The glide carries the page well past the next projects.
      assert.equal(scroll(scrolledTo(3), true), 2);
      assert.equal(scroll(scrolledTo(5), true), 2);
    },
  );

  await t.test(
    "the same holds for the window's button: the glide does not change the project",
    () => {
      const { tracker, scroll } = visitorAt(0);
      tracker.scrollInput(scrolledTo(0));
      scroll(scrolledTo(3));
      tracker.focusWindow(scrolledTo(3));
      assert.equal(scroll(scrolledTo(6), true), 3);
    },
  );

  await t.test(
    "focus holds until the visitor scrolls, and then the scroll decides after a bit",
    () => {
      const { tracker, scroll, wheel } = visitorAt(0);
      tracker.focusName(2, scrolledTo(0));
      scroll(scrolledTo(2), true);

      const at = scrolledTo(2);
      assert.equal(wheel(at, at + 30, true), 2);
      assert.equal(wheel(at + 30, scrolledTo(4), true), 4);
    },
  );

  await t.test("a key that scrolls the page counts as the visitor scrolling", () => {
    const { tracker, scroll } = visitorAt(0);
    tracker.focusWindow(scrolledTo(0));
    const at = scrolledTo(0);
    for (const key of ["ArrowDown", "PageDown", " ", "End"]) {
      const fresh = visitorAt(0);
      fresh.tracker.focusWindow(at);
      fresh.tracker.key(key, false, at);
      assert.equal(fresh.scroll(scrolledTo(3), true), 3, `${key} did not count`);
    }
    // Tab moves the focus and scrolls nothing itself.
    tracker.key("Tab", false, at);
    assert.equal(scroll(scrolledTo(3), true), 0);
  });

  await t.test(
    "an arrow the list has already used (up on the first name, down on the last) is not the visitor scrolling",
    () => {
      const { tracker, scroll } = visitorAt(0);
      tracker.focusName(8, scrolledTo(0));
      scroll(scrolledTo(8), true);
      tracker.key("ArrowDown", true, scrolledTo(8));
      assert.equal(scroll(scrolledTo(5), true), 8);
    },
  );

  await t.test(
    "focus that has left the list and the window holds nothing: the page's next jump is a scroll like any other",
    () => {
      const { tracker, scroll } = visitorAt(0);
      tracker.focusName(2, scrolledTo(0));
      scroll(scrolledTo(2), true);
      // Tab on, out of the split view: the browser jumps the page.
      assert.equal(scroll(scrolledTo(7), false), 7);
    },
  );
});

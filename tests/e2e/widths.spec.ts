import { test } from "@playwright/test";
import {
  keyRoutes,
  expectNoSidewaysScroll,
  expectTheme,
  returningVisitor,
  THEMES,
  WIDTHS,
} from "./support/site";

/**
 * One page of each kind, in both themes, at every width the design must hold
 * at. Pages of the same kind are built by the same component, so one of each
 * is enough (#160). One page load per route and theme; the window is then
 * resized, the way a visitor drags it, so the suite stays fast.
 *
 * Safari's engine gets the same pages, in the light theme.
 */
for (const theme of THEMES) {
  test.describe(`Ingen vågrät skroll, ${theme === "light" ? "ljust" : "mörkt"} tema`, () => {
    for (const route of keyRoutes()) {
      const tag = theme === "light" ? " @webkit" : "";
      test(`${route}${tag}`, async ({ page }) => {
        await returningVisitor(page, { chose: theme });
        await page.setViewportSize({ width: WIDTHS[0], height: 900 });
        await page.goto(route);
        await expectTheme(page, theme);

        for (const width of WIDTHS) {
          await test.step(`${width} px`, async () => {
            await page.setViewportSize({ width, height: 900 });
            await expectNoSidewaysScroll(page);
          });
        }
      });
    }
  });
}

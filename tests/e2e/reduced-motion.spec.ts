import { expect, test, type Page } from "@playwright/test";
import { pageContent } from "./support/content";
import {
  expectNoSidewaysScroll,
  expectPreviewing,
  homeProjects,
  keyRoutes,
  previewedProject,
  scrollSettled,
} from "./support/site";

/**
 * A visitor who has asked for less motion gets the same pages, standing
 * still: nothing moves by itself and the page scrolls without gliding.
 * (The hero flow, the walkthrough and Om mig have their own tests for this.)
 */
test.use({ viewport: { width: 1440, height: 900 } });

/** Two pictures of the window, a moment apart, are exactly the same. */
async function expectStandingStill(page: Page) {
  await expect
    .poll(
      async () => {
        const first = await page.screenshot({ animations: "allow" });
        await page.waitForTimeout(500);
        const second = await page.screenshot({ animations: "allow" });
        return first.equals(second);
      },
      { message: "the page keeps moving", timeout: 15_000 },
    )
    .toBe(true);
}

for (const route of keyRoutes()) {
  test(`med minskad rörelse har ${route} samma innehåll och står still`, async ({
    page,
  }) => {
    test.setTimeout(60_000);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(route);
    await expect(page.getByRole("contentinfo")).toBeVisible();
    const standingStill = await pageContent(page);

    // With motion the page offers the same, once what comes in by itself
    // (the hero flow's steps) has come in.
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto(route);
    await expect
      .poll(() => pageContent(page), { timeout: 25_000 })
      .toEqual(standingStill);

    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(route);
    await expect(page.getByRole("contentinfo")).toBeVisible();
    expect(await pageContent(page)).toEqual(standingStill);
    await expectNoSidewaysScroll(page);
    await expectStandingStill(page);

    const turn = 600;
    const stopsAt = await page.evaluate(
      (wanted) =>
        Math.min(
          wanted,
          document.documentElement.scrollHeight - window.innerHeight,
        ),
      turn,
    );
    await page.mouse.move(720, 450);
    await page.mouse.wheel(0, turn);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(stopsAt);
    await expectStandingStill(page);
    expect(await page.evaluate(() => window.scrollY)).toBe(stopsAt);
  });
}

test("med minskad rörelse byter skrollen fortfarande projekt i den delade vyn", async ({
  page,
}) => {
  const projects = homeProjects();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expectPreviewing(page, projects[0]);

  // Look after every notch, once the page has stopped: on a busy machine
  // several notches can land before the next look and skip a project.
  const seen = new Set<string>();
  await page.mouse.move(720, 450);
  for (let notch = 0; notch < 120 && seen.size < projects.length; notch++) {
    await page.mouse.wheel(0, 90);
    await scrollSettled(page);
    seen.add(await previewedProject(page));
  }
  expect([...seen]).toEqual(projects.map((project) => project.name));
});

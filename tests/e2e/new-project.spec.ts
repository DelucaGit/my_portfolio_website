import { expect, test, type Page } from "@playwright/test";
import { site } from "@/data/site";
import {
  FEATURED_SITE,
  homeProjectsWhenChanged,
} from "./support/featured-site";
import {
  NEW_PROJECT_MARK,
  landscapeName,
  newProject,
} from "./support/new-project";
import {
  ARCHIVE_LIST,
  allProjects,
  expectPreviewing,
  previewWindow,
  projectLinks,
  wheelToProjectList,
} from "./support/site";

const fresh = newProject();
const pictured = allProjects()[0];
const mark = (page: Page) =>
  page.getByRole("main").getByText(NEW_PROJECT_MARK, { exact: true });

test.describe("Ett nytt projekt utan bild", () => {
  test.use({ baseURL: FEATURED_SITE });

  for (const { where, path, list, next } of [
    {
      where: "startsidan",
      path: "/",
      list: undefined,
      next: homeProjectsWhenChanged()[1],
    },
    {
      where: "arkivet",
      path: "/projects/",
      list: ARCHIVE_LIST,
      next: allProjects()[0],
    },
  ]) {
    test(`${where}: står först med märket, och fönstret visar landskapet @webkit`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(path);
      const links = projectLinks(page, list);
      await expect(links.first()).toContainText(fresh.name);
      await expect(links.first()).toContainText(NEW_PROJECT_MARK);
      await expect(
        links.filter({ hasText: NEW_PROJECT_MARK }),
      ).toHaveCount(1);
      await expect(mark(page)).toHaveCount(1);

      await wheelToProjectList(page, list);
      const pane = previewWindow(page);
      await expect(
        pane.getByRole("link", { name: `Läs caset: ${fresh.name}`, exact: true }),
      ).toBeVisible();
      await expect(
        pane.getByRole("img", { name: landscapeName(fresh), exact: true }),
      ).toBeVisible();
      await expect(
        pane.getByRole("img", { name: `Skärmbild av ${fresh.name}` }),
      ).toHaveCount(0);

      await links.nth(1).focus();
      await expectPreviewing(page, next, list);
      await expect(
        pane.getByRole("img", { name: landscapeName(fresh), exact: true }),
      ).toBeHidden();
    });
  }

  test("i raderna på en smal skärm har projektet ingen trasig bild", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 900 });
    await page.goto("/projects/");
    const row = projectLinks(page, ARCHIVE_LIST).first();
    await expect(row).toContainText(fresh.name);
    await expect(row).toContainText(NEW_PROJECT_MARK);
    await expect(row.locator("img")).toHaveCount(0);
  });

  test("projektsidan visar landskapet, märket och bara de delar som har text @webkit", async ({
    page,
  }) => {
    await page.goto(`/projects/${fresh.slug}/`);
    const main = page.getByRole("main");
    await expect(
      main.getByRole("heading", { level: 1, name: fresh.name, exact: true }),
    ).toBeVisible();
    await expect(mark(page)).toBeVisible();
    await expect(main.getByText(fresh.tagline, { exact: true })).toBeVisible();
    await expect(
      main.getByText(fresh.detail.overview[0], { exact: true }),
    ).toBeVisible();
    await expect(
      main.getByRole("img", { name: landscapeName(fresh), exact: true }),
    ).toBeVisible();
    await expect(main.locator("img")).toHaveCount(0);

    const stack = main.getByRole("region", {
      name: site.projectPage.stack.heading,
    });
    for (const item of fresh.stack) {
      await expect(stack.getByText(item, { exact: true })).toBeVisible();
    }

    const text = site.projectPage;
    for (const heading of [
      text.duo.heading,
      text.results.heading,
      text.video.heading,
      text.feature.heading,
      text.mobile.heading,
      text.desktop.heading,
      text.fullPage.heading,
      text.gallery.heading,
    ]) {
      await expect(main.getByRole("heading", { name: heading })).toHaveCount(0);
    }
  });

  test("ett projekt med bild har inget märke", async ({ page }) => {
    await page.goto(`/projects/${pictured.slug}/`);
    await expect(
      page.getByRole("heading", { level: 1, name: pictured.name }),
    ).toBeVisible();
    await expect(mark(page)).toHaveCount(0);
  });
});

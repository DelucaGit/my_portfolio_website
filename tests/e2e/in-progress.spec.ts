import { expect, test, type Page } from "@playwright/test";
import { fixedBuildLog } from "./support/build-log-site";
import { FEATURED_SITE } from "./support/featured-site";
import { IDEAS_PAGE, ideaList } from "./support/ideas";
import { NEW_PROJECT_REPOSITORY, newProject } from "./support/new-project";

const HEADING = "Pågår just nu";
const fresh = newProject();
const merges = fixedBuildLog[NEW_PROJECT_REPOSITORY];

const inProgress = (page: Page) =>
  page.getByRole("main").getByRole("region", { name: HEADING });

test.describe("Pågår just nu", () => {
  test.describe("med ett nytt projekt", () => {
    test.use({ baseURL: FEATURED_SITE });

    test("står ovanför idéerna och listar bara projektet utan bild @webkit", async ({
      page,
    }) => {
      await page.goto(IDEAS_PAGE);
      const part = inProgress(page);
      await expect(
        part.getByRole("heading", { level: 2, name: HEADING }),
      ).toBeVisible();

      const items = part.getByRole("listitem");
      await expect(items).toHaveCount(1);
      await expect(items.first()).toContainText(fresh.name);

      const partBox = (await part.boundingBox())!;
      const ideasBox = (await ideaList(page).boundingBox())!;
      expect(ideasBox.y).toBeGreaterThanOrEqual(partBox.y + partBox.height);
    });

    test("visar namn, en mening och den senaste raden ur byggloggen", async ({
      page,
    }) => {
      await page.goto(IDEAS_PAGE);
      const item = inProgress(page).getByRole("listitem").first();
      await expect(item).toContainText(fresh.tagline);
      await expect(item).toContainText(merges.at(-1)!.line);
      for (const older of merges.slice(0, -1)) {
        await expect(item).not.toContainText(older.line);
      }
    });

    test("länkar till projektets sida", async ({ page }) => {
      await page.goto(IDEAS_PAGE);
      await inProgress(page)
        .getByRole("link", { name: fresh.name })
        .click();
      await expect(page).toHaveURL(new RegExp(`/projects/${fresh.slug}/$`));
      await expect(
        page.getByRole("heading", { level: 1, name: fresh.name }),
      ).toBeVisible();
    });
  });

  test("syns inte när inget projekt saknar bild", async ({ page }) => {
    await page.goto(IDEAS_PAGE);
    await expect(
      page.getByRole("heading", { level: 1, name: "Idéer" }),
    ).toBeVisible();
    await expect(page.getByRole("heading", { name: HEADING })).toHaveCount(0);
    await expect(inProgress(page)).toHaveCount(0);
  });
});

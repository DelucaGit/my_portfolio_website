import { expect, test } from "@playwright/test";
import { FEATURED_SITE } from "./support/featured-site";
import {
  forwardedIdeaAddress,
  ideaThatBecameAProject,
  projectAddress,
} from "./support/forwarded-idea";
import { IDEAS_PAGE, ideaList } from "./support/ideas";

const project = ideaThatBecameAProject();

test.describe("En idé som har blivit ett projekt", () => {
  test.use({ baseURL: FEATURED_SITE });

  test("syns inte längre bland idéerna", async ({ page }) => {
    await page.goto(IDEAS_PAGE);
    await expect(ideaList(page)).toBeVisible();
    await expect(
      ideaList(page).locator(`a[href="${forwardedIdeaAddress(project)}"]`),
    ).toHaveCount(0);
  });

  test("den gamla adressen skickar vidare till projektet", async ({ page }) => {
    await page.goto(forwardedIdeaAddress(project));
    await expect(page).toHaveURL(new RegExp(`${projectAddress(project)}$`));
    await expect(
      page.getByRole("heading", { level: 1, name: project.name }),
    ).toBeVisible();
  });

  test.describe("utan JavaScript", () => {
    test.use({ javaScriptEnabled: false });

    test("skickar ändå vidare till projektet", async ({ page }) => {
      await page.goto(forwardedIdeaAddress(project));
      await expect(page).toHaveURL(new RegExp(`${projectAddress(project)}$`));
      await expect(
        page.getByRole("heading", { level: 1, name: project.name }),
      ).toBeVisible();
    });

    test("visar en länk till projektet att följa", async ({ page }) => {
      await page.route(`**${projectAddress(project)}`, (route) =>
        route.fulfill({ status: 204 }),
      );
      await page.goto(forwardedIdeaAddress(project));
      const link = page
        .getByRole("main")
        .getByRole("link", { name: project.name });
      await expect(link).toBeVisible();
      await expect(link).toHaveAttribute("href", projectAddress(project));
    });
  });
});

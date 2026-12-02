import { expect, test } from "@playwright/test";
import { allIdeas, ideaList, ideaPage, IDEAS_PAGE } from "./support/ideas";

test.describe("Idéer", () => {
  test("listar varje idé i den ordning den står i datan, med namn och en mening", async ({
    page,
  }) => {
    await page.goto(IDEAS_PAGE);
    await expect(
      page.getByRole("heading", { level: 1, name: "Idéer" }),
    ).toBeVisible();

    const items = ideaList(page).getByRole("listitem");
    await expect(items).toHaveCount(allIdeas().length);
    for (const [index, idea] of allIdeas().entries()) {
      const item = items.nth(index);
      await expect(
        item.getByRole("link", { name: idea.name, exact: true }),
      ).toHaveAttribute("href", ideaPage(idea));
      await expect(item).toContainText(idea.sentence);
    }
  });

  test("har inga bilder och ingen delad vy", async ({ page }) => {
    await page.goto(IDEAS_PAGE);
    await expect(page.getByRole("main").getByRole("img")).toHaveCount(0);
    await expect(
      page.getByRole("complementary", {
        name: "Förhandsvisning av valt projekt",
      }),
    ).toHaveCount(0);
  });

  test("en idé i listan öppnar sin sida", async ({ page }) => {
    const [first] = allIdeas();
    await page.goto(IDEAS_PAGE);
    await ideaList(page).getByRole("link", { name: first.name }).click();
    await expect(page).toHaveURL(new RegExp(`${ideaPage(first)}$`));
    await expect(
      page.getByRole("heading", { level: 1, name: first.name }),
    ).toBeVisible();
  });
});

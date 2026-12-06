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

test.describe("Idésidan", () => {
  for (const idea of allIdeas()) {
    test(`${idea.name} berättar vad, varför och hur, i den ordningen`, async ({
      page,
    }) => {
      await page.goto(ideaPage(idea));
      const main = page.getByRole("main");
      await expect(
        main.getByRole("heading", { level: 1, name: idea.name }),
      ).toBeVisible();
      await expect(main).toContainText(idea.sentence);

      const parts = main.getByRole("region");
      await expect(parts).toHaveCount(3);
      const expected = [
        ["Vad det är", idea.what],
        ["Varför jag vill bygga det", idea.why],
        ["Hur jag tänker bygga det", idea.how],
      ];
      for (const [index, [heading, text]] of expected.entries()) {
        const part = parts.nth(index);
        await expect(
          part.getByRole("heading", { level: 2, name: heading }),
        ).toBeVisible();
        await expect(part).toContainText(text);
      }
      await expect(main.getByRole("img")).toHaveCount(idea.sketch ? 1 : 0);
    });

    const { steps } = idea;
    if (steps) {
      test(`${idea.name} visar stegen som en numrerad lista under vad det är`, async ({
        page,
      }) => {
        await page.goto(ideaPage(idea));
        const figure = page
          .getByRole("main")
          .getByRole("region", { name: "Vad det är" })
          .getByRole("figure", { name: steps.caption });
        await expect(figure).toBeVisible();

        const items = figure.getByRole("list").getByRole("listitem");
        await expect(items).toHaveCount(steps.steps.length);
        for (const [index, step] of steps.steps.entries()) {
          await expect(items.nth(index)).toContainText(step.name);
          await expect(items.nth(index)).toContainText(step.text);
        }
        if (steps.exception) {
          await expect(figure).toContainText(steps.exception.name);
          await expect(figure).toContainText(steps.exception.text);
        }
      });
    } else {
      test(`${idea.name} har inga steg`, async ({ page }) => {
        await page.goto(ideaPage(idea));
        await expect(page.getByRole("main").getByRole("figure")).toHaveCount(
          0,
        );
      });
    }
  }

  for (const idea of allIdeas()) {
    const { sketch } = idea;
    if (sketch) {
      test(`${idea.name} visar en skiss av gränssnittet, beskriven som en bild`, async ({
        page,
      }) => {
        await page.goto(ideaPage(idea));
        const main = page.getByRole("main");
        const figure = main.getByRole("figure", { name: sketch.caption });
        await expect(figure).toBeVisible();
        await expect(figure.getByRole("img", { name: sketch.alt })).toBeVisible();
        await expect(figure.getByRole("button")).toHaveCount(0);
        await expect(figure.getByRole("textbox")).toHaveCount(0);
      });
    } else {
      test(`${idea.name} har ingen skiss`, async ({ page }) => {
        await page.goto(ideaPage(idea));
        await expect(page.getByRole("main").getByRole("img")).toHaveCount(0);
      });
    }
  }

  test("länken tillbaka går till alla idéer", async ({ page }) => {
    const [first] = allIdeas();
    await page.goto(ideaPage(first));
    await page.getByRole("main").getByRole("link", { name: "Alla idéer" }).click();
    await expect(page).toHaveURL(new RegExp(`${IDEAS_PAGE}$`));
  });
});

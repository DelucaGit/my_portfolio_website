import { expect, test, type Page } from "@playwright/test";
import { allIdeas, ideaPage, prototypePage } from "./support/ideas";

const codepump = allIdeas().find((idea) => idea.slug === "codepump")!;

function prototype(page: Page) {
  return page.getByRole("main");
}

async function startPass(page: Page) {
  await page.goto(prototypePage(codepump));
  await page.getByRole("button", { name: "Starta passet" }).click();
}

async function finishWarmup(page: Page) {
  const main = prototype(page);
  for (const index of [0, 1]) {
    await main.getByRole("button", { name: "Visa svaret" }).nth(index).click();
  }
  await main.getByRole("button", { name: /Till seten/ }).click();
}

async function runCode(page: Page, code: string) {
  await prototype(page).getByRole("textbox", { name: /Din kod/ }).fill(code);
  await prototype(page).getByRole("button", { name: "Kör tester" }).click();
}

test.describe("Prototypen av CodePump", () => {
  test("har en rubrik, säger vad den visar och leder tillbaka till idén", async ({
    page,
  }) => {
    await page.goto(prototypePage(codepump));
    const main = prototype(page);
    await expect(
      main.getByRole("heading", { level: 1, name: codepump.name }),
    ).toBeVisible();
    await expect(main).toContainText(codepump.prototype!);
    await expect(main).toContainText("Exercism");

    await main.getByRole("link", { name: "Tillbaka till idén" }).click();
    await expect(page).toHaveURL(new RegExp(`${ideaPage(codepump)}$`));
  });

  test("passet visar sina fyra delar i ordning innan det startar", async ({
    page,
  }) => {
    await page.goto(prototypePage(codepump));
    const stages = prototype(page)
      .getByRole("list", { name: "Passets delar" })
      .getByRole("listitem");
    await expect(stages).toHaveText([
      /Uppvärmning/,
      /Set/,
      /Huvudlyft/,
      /Nedvarvning/,
    ]);
    await expect(prototype(page).getByRole("timer")).toHaveText("00:00");
  });

  test("uppvärmningen kontrollerar svaret mot det riktiga resultatet", async ({
    page,
  }) => {
    await startPass(page);
    const main = prototype(page);
    const next = main.getByRole("button", { name: /Till seten/ });
    await expect(next).toBeDisabled();

    const first = main.getByRole("textbox").first();
    await first.fill("3");
    await main.getByRole("button", { name: "Kontrollera" }).first().click();
    await expect(main).toContainText("Inte riktigt");

    await first.fill("2");
    await main.getByRole("button", { name: "Kontrollera" }).first().click();
    await expect(main).toContainText("Rätt: 2");

    await main.getByRole("textbox").nth(1).fill("[20,40]");
    await main.getByRole("button", { name: "Kontrollera" }).nth(1).click();
    await expect(main).toContainText("Rätt: [20, 40]");
    await expect(next).toBeEnabled();
  });

  test("testerna körs på koden i editorn och säger vad som gick fel", async ({
    page,
  }) => {
    await startPass(page);
    await finishWarmup(page);
    const main = prototype(page);
    const next = main.getByRole("button", { name: /Nästa set/ });
    await expect(next).toBeDisabled();

    await runCode(page, 'function greet(name) {\n  return "Hej " + name;\n}');
    await expect(main).toContainText("0 av 2 gick igenom");
    await expect(main).toContainText('väntade "Hej, Alice!", fick "Hej Alice"');

    await runCode(page, "function greet(name) {\n  return `Hej, ${name}!`;\n}");
    await expect(main).toContainText("2 av 2 gick igenom");
    await expect(next).toBeEnabled();
  });

  test("en loop som aldrig tar slut stoppas, och ge upp visar exempellösningen", async ({
    page,
  }) => {
    await startPass(page);
    await finishWarmup(page);
    const main = prototype(page);
    await runCode(page, "function greet(name) {\n  while (true) {}\n}");
    await expect(main.getByText(/Tog för lång tid/).first()).toBeVisible();

    await main.getByRole("button", { name: "Ge upp" }).click();
    await expect(main).toContainText("Du gav upp");
    await expect(main).toContainText("return `Hej, ${name}!`;");
    await expect(main.getByRole("button", { name: /Nästa set/ })).toBeEnabled();
  });

  test("hela passet slutar i nedvarvningen med en sammanfattning", async ({
    page,
  }) => {
    await startPass(page);
    await finishWarmup(page);
    const main = prototype(page);
    for (const name of [/Nästa set/, /Nästa set/, /Till huvudlyftet/]) {
      await main.getByRole("button", { name: "Ge upp" }).click();
      await main.getByRole("button", { name }).click();
    }
    await runCode(
      page,
      'function rovarsprak(text) {\n  return text.replace(/[bcdfghjklmnpqrstvwxz]/g, (c) => c + "o" + c);\n}',
    );
    await expect(main).toContainText("4 av 4 gick igenom");
    await main.getByRole("button", { name: /Till nedvarvningen/ }).click();

    await expect(
      main.getByRole("heading", { level: 2, name: "Nedvarvning" }),
    ).toBeVisible();
    await expect(main).toContainText("0 av 2 rätt");
    await expect(main).toContainText("0 av 3 klarade");
    await expect(main).toContainText("Klarat");
    await expect(main).toContainText("Nästa pass stannar på nivå 3");
    await expect(main.getByRole("figure")).toContainText(
      "prototypen sparar ingenting",
    );

    await main.getByRole("button", { name: "Börja om" }).click();
    await expect(
      main.getByRole("button", { name: "Starta passet" }),
    ).toBeVisible();
  });
});

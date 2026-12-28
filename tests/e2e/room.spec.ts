import { expect, expectAccessible, test } from "./helpers";

const shapes = [
  { name: "Cogumelo", price: "R$ 1.290" },
  { name: "Sino", price: "R$ 1.480" },
  { name: "Lua", price: "R$ 1.690" },
];
const glazes = ["Manteiga", "Tomate", "Anil", "Leite"];

test("as 12 combinações acendem e apagam", async ({ page }) => {
  // São 48 cliques em sequência.
  test.slow();
  await page.goto("/");
  for (const shape of shapes) {
    await page.getByRole("button", { name: shape.name, exact: true }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(shape.name);
    await expect(page.getByText(shape.price)).toBeVisible();
    for (const glaze of glazes) {
      await page.getByRole("button", { name: glaze, exact: true }).click();
      const lamp = `Luminária ${shape.name} em esmalte ${glaze.toLowerCase()} sobre uma mesa`;
      await page.getByRole("button", { name: "Acender" }).click();
      await expect(page.getByRole("img", { name: `${lamp}, acesa` })).toBeAttached();
      await page.getByRole("button", { name: "Apagar" }).click();
      await expect(page.getByRole("img", { name: `${lamp}, apagada` })).toBeAttached();
    }
  }
});

test("a sala é acessível, apagada e acesa", async ({ page }) => {
  await page.goto("/?esmalte=anil");
  await expectAccessible(page);
  await page.getByRole("button", { name: "Acender" }).click();
  await expectAccessible(page);
});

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

test("a combinação fica no endereço e volta igual ao recarregar", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Sino", exact: true }).click();
  await page.getByRole("button", { name: "Tomate", exact: true }).click();
  await page.getByLabel(/^Luz/).fill("3000");
  await expect(page).toHaveURL("/?forma=sino&esmalte=tomate&luz=3000");

  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Sino");
  await expect(page.getByRole("button", { name: "Tomate", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(page.getByLabel(/^Luz/)).toHaveValue("3000");
});

test("endereço inválido abre a combinação inicial", async ({ page }) => {
  await page.goto("/?forma=cubo&esmalte=rosa&luz=abc");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Cogumelo");
  await expect(page.getByLabel(/^Luz/)).toHaveValue("2700");
});

test("a sala é acessível, apagada e acesa", async ({ page }) => {
  await page.goto("/?esmalte=anil");
  await expectAccessible(page);
  await page.getByRole("button", { name: "Acender" }).click();
  await expectAccessible(page);
});

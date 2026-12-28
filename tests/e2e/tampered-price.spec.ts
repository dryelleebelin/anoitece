import { expect, test } from "./helpers";

test("preço alterado no navegador não muda o total", async ({ page }) => {
  let tampered = 0;
  await page.route("**/*", async (route, request) => {
    const body = request.postData();
    if (request.method() !== "POST" || !body?.includes('"cogumelo"')) return route.fallback();
    tampered++;
    // Todos os nomes de preço que a loja usa, com o valor de um centavo.
    const prices = '"priceCents":1,"unitPriceCents":1,"seenPriceCents":1,"totalCents":1,';
    await route.continue({ postData: body.replace("{", `{${prices}`) });
  });

  await page.goto("/");
  await page.getByRole("button", { name: "Pôr na sacola" }).click();
  const bag = page.getByRole("dialog", { name: "Sacola" });
  await expect(bag.getByRole("button", { name: "Aumentar" })).toHaveAttribute(
    "aria-disabled",
    "false",
  );
  expect(tampered).toBe(1);
  await expect(bag.getByText("R$ 1.290,00", { exact: true })).toBeVisible();

  await page.reload();
  await page.getByRole("button", { name: "Sacola 1" }).click();
  await expect(bag.getByText("R$ 1.290,00", { exact: true })).toBeVisible();
  await expect(bag.getByText("O preço mudou")).toHaveCount(0);
});

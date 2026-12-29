import { expect as expectAny, test as plain } from "@playwright/test";
import { expectAccessible } from "./helpers";
import { startShop } from "./server";

// O navegador sempre anota no console a resposta 404 da própria página.
plain("endereço que não existe tem página própria e leva de volta à loja", async ({ page }) => {
  for (const path of ["/nada-aqui", "/luminaria/cubo", `/pedido/${"x".repeat(32)}`]) {
    const response = await page.goto(path);
    expectAny(response?.status()).toBe(404);
    await expectAny(page.getByRole("heading", { level: 1 })).toHaveText("Página não encontrada");
    await expectAny(page).toHaveTitle("Página não encontrada | Anoitece");
  }
  await expectAccessible(page);
  await page.getByRole("link", { name: "Ir para a loja" }).click();
  await expectAny(page.getByRole("heading", { level: 1 })).toHaveText("Cogumelo");
});

plain(
  "com o banco fora do ar, a loja explica e deixa tentar de novo",
  async ({ page }, { project }) => {
    plain.skip(!project.name.startsWith("chromium"), "O servidor é o mesmo para todos");
    plain.slow();
    const port = project.name === "chromium" ? 3197 : 3198;
    const shop = startShop(port, { DATABASE_URL: "postgres://ninguem@127.0.0.1:9/nada" });
    try {
      const url = `http://localhost:${port}/pedido/${"x".repeat(32)}`;
      await expectAny
        .poll(
          () =>
            page.goto(url).then(
              (response) => response?.status(),
              () => 0,
            ),
          {
            timeout: 60_000,
          },
        )
        .toBe(500);
      await expectAny(page.getByRole("heading", { level: 1 })).toHaveText("A página não abriu");
      await expectAny(page).toHaveTitle("A página não abriu | Anoitece");
      await expectAccessible(page);
      await page.getByRole("button", { name: "Tentar de novo" }).click();
      await expectAny(page.getByRole("heading", { level: 1 })).toHaveText("A página não abriu");
    } finally {
      shop.stop();
    }
  },
);

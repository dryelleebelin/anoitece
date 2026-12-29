import { expect, test } from "@playwright/test";
import { startShop } from "./server";

test("a loja não inicia sem uma chave de teste da Stripe", async ({}, { project }) => {
  test.skip(project.name !== "chromium", "Não depende do navegador");
  test.slow();
  for (const key of ["", "sk_live_exemplo"]) {
    const { code, output } = await startShop(3199, { STRIPE_SECRET_KEY: key }).ended;
    expect(code).toBe(1);
    expect(output).toContain("A loja não iniciou.");
    expect(output).not.toContain("sk_live_exemplo");
  }
});

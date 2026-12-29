import type { Page } from "@playwright/test";
import { signedEvent, SIMULATOR } from "../stripe/sessions";
import { lowContrastTexts } from "./contrast";
import { expect, expectAccessible, test } from "./helpers";

const bag = (page: Page) => page.getByRole("dialog", { name: "Sacola" });
const title = (page: Page, name: string) => page.getByRole("heading", { level: 1, name });

/** Põe uma peça na sacola e vai até a página de pagamento do simulador. */
async function goToPayment(page: Page, path = "/luminaria/cogumelo?esmalte=tomate&luz=3000") {
  await page.goto(path);
  await page.getByRole("button", { name: "Pôr na sacola" }).click();
  await bag(page).getByRole("button", { name: "Pagar" }).click();
  await page.waitForURL(`${SIMULATOR.url}/pagar/**`);
}

const finish = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true }).click();

test("compra completa: da sala ao pedido pago, com a peça acesa", async ({ page }) => {
  await page.goto("/luminaria/sino?esmalte=anil");
  await page.getByRole("button", { name: "Pôr na sacola" }).click();
  await expect(bag(page).getByText("4242 4242 4242 4242")).toBeVisible();
  await expect(bag(page).getByText("Esta loja é uma demonstração")).toBeVisible();
  await bag(page).getByRole("button", { name: "Pagar" }).click();
  await page.waitForURL(`${SIMULATOR.url}/pagar/**`);
  await expect(page.locator("#total")).toHaveText("R$ 1.480,00");

  await finish(page, "Pagar");
  await page.waitForURL(/\/pedido\/[\w-]{32}$/);
  await expect(title(page, "Pedido pago")).toBeVisible();
  await expect(page.locator("[data-lit]").first()).toHaveAttribute("data-lit", "true");
  await expect(page.getByRole("region", { name: "Resumo" })).toContainText("R$ 1.480,00");
  await expect(page.getByText("marca fictícia")).toBeVisible();

  await page.reload();
  await expect(title(page, "Pedido pago")).toBeVisible();
  await page.getByRole("link", { name: "Voltar para a loja" }).click();
  await expect(page.getByRole("button", { name: "Sacola 0" })).toBeVisible();
});

test("com o aviso da Stripe atrasado, a página confirma sozinha", async ({ page }) => {
  await goToPayment(page);
  await finish(page, "Pagar sem avisar a loja");
  await expect(title(page, "Pedido pago")).toBeVisible();
});

test("enquanto a Stripe processa, mostra que está confirmando e depois acende", async ({
  page,
  request,
}) => {
  await goToPayment(page);
  const confirm = page.url().replace("/pagar/", "/confirmar/");
  await finish(page, "Deixar em processamento");
  await expect(title(page, "Confirmando pagamento")).toBeVisible();
  await expect(page.locator("[data-lit]").first()).toHaveAttribute("data-lit", "false");
  await expectAccessible(page);
  await request.post(confirm);
  await expect(title(page, "Pedido pago")).toBeVisible({ timeout: 10_000 });
});

test("cartão recusado: a pessoa tenta de novo e a compra segue", async ({ page }) => {
  await goToPayment(page);
  await finish(page, "Usar cartão recusado");
  await expect(page.getByRole("alert")).toHaveText("Seu cartão foi recusado.");
  await finish(page, "Pagar");
  await expect(title(page, "Pedido pago")).toBeVisible();
});

test("o pagamento simulado diz o que é, cabe na tela e é acessível", async ({ page }) => {
  await goToPayment(page);
  await expect(title(page, "Pagamento simulado")).toBeVisible();
  await expect(page.getByText("Nada é cobrado.")).toBeVisible();
  await expect(page.getByText("Cogumelo, esmalte tomate")).toBeVisible();
  await expectAccessible(page);
  expect(await lowContrastTexts(page)).toEqual([]);
  for (const width of [320, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  }
});

test("com mais de uma peça, o pagamento e o pedido mostram todas", async ({ page }) => {
  test.slow();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/?esmalte=tomate");
  for (const shape of ["Cogumelo", "Lua", "Lua"]) {
    await page.getByRole("button", { name: shape, exact: true }).click();
    await page.getByRole("button", { name: "Pôr na sacola" }).click();
    await bag(page).getByRole("button", { name: "Fechar" }).click();
  }
  await page.getByRole("button", { name: /^Sacola/ }).click();
  await bag(page).getByRole("button", { name: "Pagar" }).click();
  await page.waitForURL(`${SIMULATOR.url}/pagar/**`);
  const summary = page.getByRole("region", { name: "Resumo" }).getByRole("listitem");
  const lamps = page.locator("[class*=stack] > div");

  const expectBoth = async () => {
    await expect(summary).toHaveCount(2);
    await expect(summary.nth(0)).toContainText("Cogumelo");
    await expect(summary.nth(1)).toContainText("Lua");
    await expect(summary.nth(1)).toContainText("2 ×");
    await expect(summary.locator("img").first()).toBeVisible();
    await expect(lamps).toHaveCount(2);
    for (const lamp of await lamps.all()) await expect(lamp).toBeInViewport({ ratio: 0.3 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    await expectAccessible(page);
    expect(await lowContrastTexts(page)).toEqual([]);
  };
  await expectBoth();
  await finish(page, "Pagar");
  await expect(title(page, "Pedido pago")).toBeVisible();
  await expectBoth();
  await expect(page.getByText("R$ 4.670,00")).toBeVisible();

  // Celular deitado: a coluna de texto não invade os blocos.
  await page.setViewportSize({ width: 844, height: 390 });
  const text = await page.getByText("O pagamento de teste foi confirmado").boundingBox();
  const block = await lamps.first().boundingBox();
  expect((text?.x ?? 0) + (text?.width ?? Infinity)).toBeLessThanOrEqual(block?.x ?? 0);
});

test("voltar sem pagar permite continuar ou cancelar, e a sacola fica", async ({ page }) => {
  // Cada análise do axe leva segundos no WebKit, e aqui são várias.
  test.slow();
  await goToPayment(page);
  const paymentUrl = page.url();
  await page.getByRole("link", { name: "Voltar" }).click();
  await expect(title(page, "Pagamento em aberto")).toBeVisible();
  await expectAccessible(page);
  await expect(page.getByRole("link", { name: "Continuar pagamento" })).toHaveAttribute(
    "href",
    paymentUrl,
  );
  await page.getByRole("button", { name: "Cancelar pedido" }).click();
  await expect(title(page, "Pedido cancelado")).toBeVisible();
  await expectAccessible(page);

  await page.getByRole("link", { name: "Voltar para a loja" }).click();
  await expect(page.getByRole("button", { name: "Sacola 1" })).toBeVisible();
  await page.goto(paymentUrl);
  await expect(title(page, "Pagamento encerrado")).toBeVisible();
});

test("voltar pelo navegador e pagar de novo abre outra cobrança com o mesmo total", async ({
  page,
}) => {
  await goToPayment(page);
  const first = page.url();
  await page.goBack();
  await page.getByRole("button", { name: /^Sacola/ }).click();
  await bag(page).getByRole("button", { name: "Pagar" }).click();
  await page.waitForURL((url) => url.href.startsWith(SIMULATOR.url) && url.href !== first);
  await expect(page.locator("#total")).toHaveText("R$ 1.290,00");
});

test("se o pagamento não abre, a sacola avisa e continua como estava", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Pôr na sacola" }).click();
  await expect(bag(page).getByRole("button", { name: "Aumentar" })).toHaveAttribute(
    "aria-disabled",
    "false",
  );
  await page.route("**/*", (route, request) =>
    request.method() === "POST"
      ? route.fulfill({ status: 200, contentType: "text/plain", body: "" })
      : route.fallback(),
  );
  await bag(page).getByRole("button", { name: "Pagar" }).click();
  await expect(bag(page).getByRole("alert")).toContainText("Sua sacola continua aqui.");
  await expect(bag(page).getByRole("button", { name: "Pagar" })).toBeVisible();
  await expect(bag(page).getByText("R$ 1.290,00", { exact: true })).toBeVisible();
});

test("o endereço do webhook recusa assinatura falsa", async ({ request }) => {
  const { body, signature } = signedEvent(
    "checkout.session.completed",
    { id: "cs_test_falsa" } as Parameters<typeof signedEvent>[1],
    { secret: "whsec_falso" },
  );
  const send = (headers: Record<string, string>) =>
    request.post("/api/stripe/webhook", { data: body, headers });
  expect((await send({ "stripe-signature": signature })).status()).toBe(400);
  expect((await send({})).status()).toBe(400);
});

test("pedido que não existe responde 404", async ({ request }) => {
  expect((await request.get(`/pedido/${"x".repeat(32)}`)).status()).toBe(404);
  expect((await request.get("/pedido/qualquer")).status()).toBe(404);
});

for (const width of [320, 360, 390, 768, 1024, 1280, 1440, 1920]) {
  test(`em ${width} px o pedido cabe na tela`, async ({ page, isMobile }) => {
    test.skip(isMobile, "As larguras já são cobertas nos perfis de computador");
    await page.setViewportSize({ width, height: 800 });
    await goToPayment(page);
    await finish(page, "Pagar");
    await expect(title(page, "Pedido pago")).toBeVisible();
    await expectAccessible(page);
    const problems = await page.evaluate(() => {
      const found: string[] = [];
      if (document.documentElement.scrollWidth > window.innerWidth) found.push("rolagem lateral");
      for (const element of document.querySelectorAll<HTMLElement>("h1, h2, p, li, a, button")) {
        const box = element.getBoundingClientRect();
        if (box.left < 0 || box.right > window.innerWidth + 0.5) {
          found.push(`fora: ${element.textContent}`);
        }
        if (element.matches("a, button") && box.height < 44) {
          found.push(`alvo pequeno: ${element.textContent}`);
        }
      }
      return found;
    });
    expect(problems).toEqual([]);
  });
}

test("o pedido pago se lê bem com a luz mais clara", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await goToPayment(page, "/luminaria/lua?esmalte=anil&luz=4000");
  await finish(page, "Pagar");
  await expect(title(page, "Pedido pago")).toBeVisible();
  expect(await lowContrastTexts(page)).toEqual([]);
});

/** Segura o primeiro envio ao servidor, como em uma rede ruim. Os seguintes passam direto. */
async function delayFirstChange(page: Page) {
  let first = true;
  await page.route("**/*", async (route, request) => {
    if (request.method() === "POST" && first) {
      first = false;
      await new Promise((resolve) => setTimeout(resolve, 1500));
    }
    await route.fallback();
  });
}

test("pagar logo depois de mudar a quantidade cobra o que está na tela", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Pôr na sacola" }).click();
  await expect(bag(page).getByRole("button", { name: "Aumentar" })).toHaveAttribute(
    "aria-disabled",
    "false",
  );
  await delayFirstChange(page);
  await bag(page).getByRole("button", { name: "Aumentar" }).click();
  await expect(bag(page).getByText("R$ 2.580,00", { exact: true })).toBeVisible();
  await bag(page).getByRole("button", { name: "Pagar" }).click();
  await page.waitForURL(`${SIMULATOR.url}/pagar/**`);
  await expect(page.locator("#total")).toHaveText("R$ 2.580,00");
});

test("pagar antes de a primeira peça ser guardada não diz que a sacola está vazia", async ({
  page,
}) => {
  await delayFirstChange(page);
  await page.goto("/");
  await page.getByRole("button", { name: "Pôr na sacola" }).click();
  await bag(page).getByRole("button", { name: "Pagar" }).click();
  await page.waitForURL(`${SIMULATOR.url}/pagar/**`);
  await expect(page.locator("#total")).toHaveText("R$ 1.290,00");
});

test("se a última mudança falha, não abre o pagamento com outro valor", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Pôr na sacola" }).click();
  await expect(bag(page).getByRole("button", { name: "Aumentar" })).toHaveAttribute(
    "aria-disabled",
    "false",
  );
  let first = true;
  await page.route("**/*", async (route, request) => {
    if (request.method() !== "POST" || !first) return route.fallback();
    first = false;
    await new Promise((resolve) => setTimeout(resolve, 1000));
    await route.fulfill({ status: 200, contentType: "text/plain", body: "" });
  });
  await bag(page).getByRole("button", { name: "Aumentar" }).click();
  await bag(page).getByRole("button", { name: "Pagar" }).click();
  await expect(bag(page).getByRole("alert")).toBeVisible();
  await expect(bag(page).getByText("R$ 1.290,00", { exact: true })).toBeVisible();
  await expect(bag(page).getByRole("button", { name: "Pagar" })).toBeVisible();
  expect(page.url()).toContain("localhost:3100");
});

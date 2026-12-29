import type { Page } from "@playwright/test";
import { signedEvent, SIMULATOR } from "../stripe/sessions";
import { lowContrastTexts } from "./contrast";
import { expect, expectAccessible, test } from "./helpers";

const bag = (page: Page) => page.getByRole("dialog", { name: "Sacola" });
const title = (page: Page, name: string) => page.getByRole("heading", { level: 1, name });

/** Da sacola aberta até a confirmação, ainda dentro da loja. */
async function review(page: Page) {
  await bag(page).getByRole("button", { name: "Pagar" }).click();
  await page.waitForURL("**/confirmar");
  await expect(title(page, "Confirme seu pedido")).toBeVisible();
}

const payButton = (page: Page) => page.getByRole("button", { name: "Ir para o pagamento" });

async function confirm(page: Page) {
  await payButton(page).click();
  await page.waitForURL(`${SIMULATOR.url}/pagar/**`);
}

/** Põe uma peça na sacola e vai até a página de pagamento do simulador. */
async function goToPayment(page: Page, path = "/luminaria/cogumelo?esmalte=tomate&luz=3000") {
  await page.goto(path);
  await page.getByRole("button", { name: "Pôr na sacola" }).click();
  await review(page);
  await confirm(page);
}

const finish = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true }).click();

test("compra completa: da sala ao pedido pago, com a peça acesa", async ({ page }) => {
  await page.goto("/luminaria/sino?esmalte=anil");
  await page.getByRole("button", { name: "Pôr na sacola" }).click();
  await review(page);
  await expect(page.getByText("4242 4242 4242 4242")).toBeVisible();
  await expect(page.getByText("Esta loja é uma demonstração")).toBeVisible();
  await expect(page.getByRole("region", { name: "Resumo" })).toContainText("R$ 1.480,00");
  await confirm(page);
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

test("com mais de uma peça, a confirmação, o pagamento e o pedido mostram todas", async ({
  page,
}) => {
  test.slow();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/?esmalte=tomate");
  for (const shape of ["Cogumelo", "Lua", "Lua"]) {
    await page.getByRole("button", { name: shape, exact: true }).click();
    await page.getByRole("button", { name: "Pôr na sacola" }).click();
    await bag(page).getByRole("button", { name: "Fechar" }).click();
  }
  await page.getByRole("button", { name: /^Sacola/ }).click();
  await review(page);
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
  await confirm(page);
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
  await expect(title(page, "Confirme seu pedido")).toBeVisible();
  await payButton(page).click();
  await page.waitForURL((url) => url.href.startsWith(SIMULATOR.url) && url.href !== first);
  await expect(page.locator("#total")).toHaveText("R$ 1.290,00");
});

test("se o pagamento não abre, a confirmação avisa e continua como estava", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Pôr na sacola" }).click();
  await review(page);
  await page.route("**/*", (route, request) =>
    request.method() === "POST"
      ? route.fulfill({ status: 200, contentType: "text/plain", body: "" })
      : route.fallback(),
  );
  await payButton(page).click();
  const alert = page.getByRole("region", { name: "Resumo" }).getByRole("alert");
  await expect(alert).toContainText("Sua sacola continua guardada.");
  await expect(payButton(page)).toBeVisible();
  await expect(page.getByText("R$ 1.290,00", { exact: true })).toBeVisible();
});

test("se a sacola muda em outra aba, a pessoa confere de novo antes de pagar", async ({
  page,
  context,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Pôr na sacola" }).click();
  await review(page);

  const other = await context.newPage();
  await other.goto("/");
  await other.getByRole("button", { name: "Pôr na sacola" }).click();
  await expect(bag(other).getByRole("button", { name: "Aumentar" })).toHaveAttribute(
    "aria-disabled",
    "false",
  );
  await expect(bag(other).getByText("R$ 2.580,00", { exact: true })).toBeVisible();
  await other.close();

  await payButton(page).click();
  const summary = page.getByRole("region", { name: "Resumo" });
  await expect(summary.getByRole("alert")).toContainText("confira antes de seguir");
  await expect(summary).toContainText("R$ 2.580,00");
  expect(page.url()).toMatch(/\/confirmar$/);
  await confirm(page);
  await expect(page.locator("#total")).toHaveText("R$ 2.580,00");
});

test("da confirmação dá para voltar e mudar a sacola", async ({ page }) => {
  await page.goto("/luminaria/lua?esmalte=anil&luz=3500");
  await page.getByRole("button", { name: "Pôr na sacola" }).click();
  await review(page);
  await page.getByRole("link", { name: "Mudar a sacola" }).click();
  await expect(bag(page).getByRole("button", { name: "Aumentar" })).toBeVisible();
  // A sala traz a peça que estava sendo comprada, e o endereço volta ao normal.
  await expect(page).toHaveURL("/?forma=lua&esmalte=anil&luz=3500");
  await bag(page).getByRole("button", { name: "Remover Lua, esmalte anil" }).click();
  await expect(bag(page).getByText("Sua sacola está vazia.")).toBeVisible();
});

test("sem nada na sacola, a confirmação leva de volta à loja", async ({ page }) => {
  await page.goto("/confirmar");
  await expect(title(page, "Nada para pagar")).toBeVisible();
  await expect(payButton(page)).toHaveCount(0);
  await expectAccessible(page);
  await page.getByRole("link", { name: "Voltar para a loja" }).click();
  await expect(page.getByRole("button", { name: "Pôr na sacola" })).toBeVisible();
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

const layoutProblems = (page: Page) =>
  page.evaluate(() => {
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

for (const width of [320, 360, 390, 768, 1024, 1280, 1440, 1920]) {
  test(`em ${width} px a confirmação e o pedido cabem na tela`, async ({ page, isMobile }) => {
    test.skip(isMobile, "As larguras já são cobertas nos perfis de computador");
    // Duas telas com análise do axe, que leva segundos no WebKit.
    test.slow();
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/luminaria/cogumelo?esmalte=tomate");
    await page.getByRole("button", { name: "Pôr na sacola" }).click();
    await review(page);
    await expectAccessible(page);
    expect(await layoutProblems(page)).toEqual([]);
    await confirm(page);
    await finish(page, "Pagar");
    await expect(title(page, "Pedido pago")).toBeVisible();
    await expectAccessible(page);
    expect(await layoutProblems(page)).toEqual([]);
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
  await review(page);
  await expect(page.getByText("R$ 2.580,00", { exact: true })).toBeVisible();
  await confirm(page);
  await expect(page.locator("#total")).toHaveText("R$ 2.580,00");
});

test("pagar antes de a primeira peça ser guardada não diz que a sacola está vazia", async ({
  page,
}) => {
  await delayFirstChange(page);
  await page.goto("/");
  await page.getByRole("button", { name: "Pôr na sacola" }).click();
  await review(page);
  await confirm(page);
  await expect(page.locator("#total")).toHaveText("R$ 1.290,00");
});

test("pôr na sacola logo depois de escolher não atrapalha a ida para a confirmação", async ({
  page,
}) => {
  const refreshes: string[] = [];
  page.on("request", (request) => {
    if (new URL(request.url()).searchParams.has("_rsc")) refreshes.push(request.url());
  });
  await delayFirstChange(page);
  await page.goto("/");
  const choose = page.getByRole("button", { name: "Lua", exact: true });
  const add = page.getByRole("button", { name: "Pôr na sacola" });
  // A sala já responde: os cliques seguintes não esperam por ela.
  const other = page.getByRole("button", { name: "Sino", exact: true });
  await other.click();
  await expect(other).toHaveAttribute("aria-pressed", "true");
  // Os dois cliques juntos: a sala só troca o endereço 0,2 s depois da escolha.
  await choose.evaluate((element: HTMLElement) => element.click());
  await add.evaluate((element: HTMLElement) => element.click());
  await expect(bag(page).getByRole("button", { name: "Aumentar" })).toHaveAttribute(
    "aria-disabled",
    "false",
    { timeout: 15_000 },
  );
  await expect(page).toHaveURL("/?forma=lua");
  // Se o endereço mudasse no meio do envio, o Next.js buscaria a página de novo, e o Safari e o
  // Firefox voltariam para cá ao clicar em pagar.
  await page.waitForTimeout(500);
  expect(refreshes).toEqual([]);
  await review(page);
  await expect(page.getByText("R$ 1.690,00", { exact: true })).toBeVisible();
});

test("pagar logo depois de escolher não se perde quando o endereço muda", async ({ page }) => {
  // O endereço acompanha a escolha 0,2 s depois. Aqui demora mais, para cair no meio da ida.
  await page.addInitScript(() => {
    const original = window.setTimeout.bind(window);
    window.setTimeout = ((handler: () => void, delay?: number) =>
      original(handler, delay === 200 ? 2000 : delay)) as typeof window.setTimeout;
  });
  await page.route(
    (url) => url.pathname === "/confirmar",
    async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 3000));
      await route.fallback();
    },
  );
  await page.goto("/");
  await page.getByRole("button", { name: "Lua", exact: true }).click();
  await page.getByRole("button", { name: "Pôr na sacola" }).click();
  await review(page);
  await expect(page.getByText("R$ 1.690,00", { exact: true })).toBeVisible();

  await page.goBack();
  await expect(page).toHaveURL("/?forma=lua");
  await expect(page.getByRole("heading", { level: 1, name: "Lua" })).toBeVisible();
});

test("voltar da confirmação pelo navegador mostra a sacola como ficou", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Pôr na sacola" }).click();
  const increase = bag(page).getByRole("button", { name: "Aumentar" });
  await expect(increase).toHaveAttribute("aria-disabled", "false");
  await increase.click();
  await review(page);
  await page.goBack();
  await expect(page.getByRole("button", { name: /^Sacola/ })).toContainText("2");
});

test("se a última mudança falha, não segue para a confirmação com outro valor", async ({
  page,
}) => {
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
  expect(page.url()).not.toContain("/confirmar");
});

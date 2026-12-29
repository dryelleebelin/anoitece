import type { Page } from "@playwright/test";
import { expect, expectAccessible, test } from "./helpers";

const bag = (page: Page) => page.getByRole("dialog", { name: "Sacola" });
const line = (page: Page, name: string) =>
  bag(page).getByRole("listitem").filter({ hasText: name });

async function add(page: Page, ...shapes: string[]) {
  for (const shape of shapes) {
    await page.getByRole("button", { name: shape, exact: true }).click();
    await page.getByRole("button", { name: "Pôr na sacola" }).click();
    await expect(line(page, shape).getByRole("button", { name: "Aumentar" })).toHaveAttribute(
      "aria-disabled",
      "false",
    );
    await bag(page).getByRole("button", { name: "Fechar" }).click();
  }
}

const openBag = (page: Page) => page.getByRole("button", { name: /^Sacola/ }).click();

/** Os pedidos que mudam a sacola são os únicos POST da página. */
const onMutation = (page: Page, handler: Parameters<Page["route"]>[1]) =>
  page.route("**/*", (route, request) =>
    request.method() === "POST" ? handler(route, request) : route.fallback(),
  );

test("pôr na sacola abre a sacola, e ela resiste a recarregar, voltar e abrir outra aba", async ({
  page,
  context,
}) => {
  await page.goto("/luminaria/sino?esmalte=tomate&luz=3000");
  await page.getByRole("button", { name: "Pôr na sacola" }).click();
  await expect(line(page, "Sino")).toContainText("Esmalte tomate, luz de 3000 K");
  await expect(line(page, "Sino")).toContainText("R$ 1.480");
  await expect(line(page, "Sino").getByRole("button", { name: /^Remover/ })).toHaveAttribute(
    "aria-disabled",
    "false",
  );

  await page.reload();
  await expect(page.getByRole("button", { name: "Sacola 1" })).toBeVisible();

  await page.goto("/luminaria/lua");
  await page.goBack();
  await expect(page.getByRole("button", { name: "Sacola 1" })).toBeVisible();

  const other = await context.newPage();
  await other.goto("/");
  await openBag(other);
  await expect(line(other, "Sino")).toContainText("R$ 1.480");

  const [cookie] = await context.cookies();
  expect(cookie).toMatchObject({ httpOnly: true, sameSite: "Lax" });
  const days = ((cookie?.expires ?? 0) - Date.now() / 1000) / 86_400;
  expect(days).toBeCloseTo(30, 1);
});

test("um de cada soma R$ 4.460,00 e dois Cogumelos, R$ 2.580,00", async ({ page }) => {
  await page.goto("/");
  await add(page, "Cogumelo", "Sino", "Lua");
  await openBag(page);
  await expect(bag(page).getByText("R$ 4.460,00", { exact: true })).toBeVisible();

  await line(page, "Sino")
    .getByRole("button", { name: /^Remover/ })
    .click();
  await line(page, "Lua")
    .getByRole("button", { name: /^Remover/ })
    .click();
  await line(page, "Cogumelo").getByRole("button", { name: "Aumentar" }).click();
  await expect(bag(page).getByText("R$ 2.580,00", { exact: true })).toBeVisible();
});

test("para em 5 unidades por peça", async ({ page }) => {
  await page.goto("/");
  await add(page, "Lua");
  await openBag(page);
  const more = line(page, "Lua").getByRole("button", { name: "Aumentar" });
  for (let quantity = 2; quantity <= 5; quantity++) await more.click();
  await expect(more).toHaveAttribute("aria-disabled", "true");
  await more.dispatchEvent("click");
  await expect(bag(page).getByText("R$ 8.450,00", { exact: true })).toBeVisible();

  await bag(page).getByRole("button", { name: "Fechar" }).click();
  await page.getByRole("button", { name: "Pôr na sacola" }).click();
  await expect(bag(page).getByRole("alert")).toHaveText("O limite é de 5 unidades por peça.");
  await expect(bag(page).getByText("R$ 8.450,00", { exact: true })).toBeVisible();
});

test("remover a última peça mostra a sacola vazia, sem total", async ({ page }) => {
  await page.goto("/");
  await add(page, "Cogumelo");
  await openBag(page);
  await line(page, "Cogumelo")
    .getByRole("button", { name: /^Remover/ })
    .click();
  await expect(bag(page).getByText("Sua sacola está vazia.")).toBeVisible();
  await expect(bag(page).getByText("Total")).toHaveCount(0);
  await expect(bag(page).getByRole("button", { name: "Fechar" })).toBeFocused();
  await bag(page).getByRole("button", { name: "Voltar para a sala" }).click();
  await expect(bag(page)).toBeHidden();
  await page.reload();
  await expect(page.getByRole("button", { name: "Sacola 0" })).toBeVisible();
});

test("se o servidor não responde, a sacola volta ao que era", async ({ page }) => {
  await page.goto("/");
  await add(page, "Cogumelo");
  await openBag(page);
  await expect(bag(page).getByText("R$ 1.290,00", { exact: true })).toBeVisible();

  // Um servidor fora do ar, sem o erro de rede que o navegador escreve no console.
  await onMutation(page, (route) =>
    route.fulfill({ status: 200, contentType: "text/plain", body: "" }),
  );
  await line(page, "Cogumelo").getByRole("button", { name: "Aumentar" }).click();
  await expect(bag(page).getByRole("alert")).toContainText("O servidor não respondeu");
  await expect(bag(page).getByText("R$ 1.290,00", { exact: true })).toBeVisible();
});

test("avisa quando o preço mudou e quando a peça saiu do catálogo", async ({ page }) => {
  await page.goto("/");
  await add(page, "Cogumelo", "Sino");
  // Muda só a resposta desta página, para não mexer no catálogo dos outros testes.
  await onMutation(page, async (route) => {
    const response = await route.fetch();
    const body = (await response.text())
      .replace(/("shapeId":"cogumelo".*?"seenPriceCents":)129000/, "$1120000")
      .replace(/("shapeId":"sino".*?"available":)true/, "$1false");
    await route.fulfill({ response, body });
  });
  await openBag(page);
  await expect(line(page, "Cogumelo")).toContainText("O preço mudou de R$ 1.200 para R$ 1.290.");
  await expect(line(page, "Sino")).toContainText("Saiu do catálogo e não entra no total.");
  await expect(bag(page).getByText("R$ 1.290,00", { exact: true })).toBeVisible();
});

test("abre e fecha pelo teclado, e devolve o foco", async ({ page, browserName }) => {
  test.skip(browserName === "webkit", "O Safari só foca botões com a opção de acesso do sistema");
  await page.goto("/");
  const add = page.getByRole("button", { name: "Pôr na sacola" });
  await add.focus();
  await page.keyboard.press("Enter");
  await expect(bag(page)).toBeVisible();
  await expect(bag(page).getByRole("button", { name: "Fechar" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(bag(page)).toBeHidden();
  await expect(add).toBeFocused();
});

test("a sacola é acessível, vazia e cheia, de dia e de noite", async ({ page }) => {
  // Cada análise do axe leva segundos no WebKit, e aqui são várias.
  test.slow();
  await page.goto("/?esmalte=anil");
  await openBag(page);
  await expect(bag(page)).toBeVisible();
  await expectAccessible(page);
  await bag(page).getByRole("button", { name: "Fechar" }).click();
  await add(page, "Cogumelo");
  await openBag(page);
  await expectAccessible(page);
  await bag(page).getByRole("button", { name: "Fechar" }).click();
  await page.getByRole("button", { name: "Acender" }).click();
  await openBag(page);
  await expectAccessible(page);
});

for (const width of [320, 360, 390, 768, 1280]) {
  test(`em ${width} px a sacola cabe na tela`, async ({ page, isMobile }) => {
    test.skip(isMobile, "As larguras já são cobertas nos perfis de computador");
    await page.setViewportSize({ width, height: 700 });
    await page.goto("/");
    await add(page, "Cogumelo", "Sino", "Lua");
    await openBag(page);
    const problems = await bag(page).evaluate(async (dialog) => {
      await Promise.allSettled(document.getAnimations().map((animation) => animation.finished));
      const found: string[] = [];
      if (document.documentElement.scrollWidth > window.innerWidth) found.push("rolagem lateral");
      for (const element of dialog.querySelectorAll<HTMLElement>("p, button, strong, h2")) {
        if (element.matches(".visually-hidden")) continue;
        const box = element.getBoundingClientRect();
        if (box.left < 0 || box.right > window.innerWidth + 0.5) {
          found.push(`fora: ${element.textContent}`);
        }
        if (element.matches("button") && (box.width < 44 || box.height < 44)) {
          found.push(`alvo pequeno: ${element.ariaLabel ?? element.textContent}`);
        }
      }
      return found;
    });
    expect(problems).toEqual([]);
  });
}

test("duas mudanças seguidas chegam ao servidor em ordem", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Pôr na sacola" }).click();
  const bag = page.getByRole("dialog", { name: "Sacola" });
  const more = bag.getByRole("button", { name: "Aumentar" });
  await expect(more).toHaveAttribute("aria-disabled", "false");
  let first = true;
  await page.route("**/*", async (route, request) => {
    if (request.method() === "POST" && first) {
      first = false;
      await new Promise((resolve) => setTimeout(resolve, 1500));
    }
    await route.fallback();
  });
  await more.click();
  await more.click();
  await expect(bag.getByText("R$ 3.870,00", { exact: true })).toBeVisible();
  await page.waitForTimeout(2500);
  await page.reload();
  await expect(page.getByRole("button", { name: "Sacola 3" })).toBeVisible();
});

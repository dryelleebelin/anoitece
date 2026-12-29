import type { Page } from "@playwright/test";
import { expect, firstGesture, hasFastWebgl, steadyFrames, test } from "./helpers";

const room = (page: Page) => page.getByRole("region", { name: "Sala" });

const litImage = (page: Page) => room(page).locator("[data-visible] img").last();

/** Opacidade final da imagem acesa, depois da transição. */
const expectLit = (page: Page, lit: boolean) =>
  expect(room(page).locator("[data-visible]").last()).toHaveCSS("opacity", lit ? "1" : "0");

const expectLoaded = (page: Page) =>
  expect
    .poll(() =>
      room(page)
        .locator("picture img")
        .evaluateAll((images) =>
          images.every((image) => image instanceof HTMLImageElement && image.naturalWidth > 0),
        ),
    )
    .toBe(true);

test.describe("sem WebGL", () => {
  test("a imagem aparece antes do JavaScript", async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto("/?forma=lua&esmalte=leite");
    await expect(room(page).locator("picture img").first()).toBeVisible();
    await expect(room(page).locator("picture img").first()).toHaveAttribute(
      "src",
      /lua-leite-apagada/,
    );
    await context.close();
  });

  test("acender troca a imagem, pelo botão e pelo toque na peça", async ({ page }) => {
    await page.goto("/");
    await expectLoaded(page);
    await expectLit(page, false);
    await page.getByRole("button", { name: "Acender" }).click();
    await expectLit(page, true);
    await page.locator("canvas").click({ position: { x: 180, y: 330 } });
    await expectLit(page, false);
  });

  test("trocar a peça mostra a imagem certa, sem acumular camadas", async ({ page }) => {
    await page.goto("/");
    for (const [shape, file] of [
      ["Sino", "sino"],
      ["Lua", "lua"],
      ["Cogumelo", "cogumelo"],
    ] as const) {
      await page.getByRole("button", { name: shape, exact: true }).click();
      await expect(litImage(page)).toHaveAttribute("src", new RegExp(`${file}-manteiga-acesa`));
    }
    await expect(room(page).locator("picture")).toHaveCount(2);
    await expectLoaded(page);
  });

  test("a temperatura muda a cor da imagem", async ({ page }) => {
    await page.goto("/?luz=4000");
    await expect(room(page).locator("[data-visible]")).toHaveCSS("filter", /url/);
    await page.goto("/");
    await expect(room(page).locator("[data-visible]")).toHaveCSS("filter", "none");
  });
});

test.describe("com WebGL", () => {
  test.use({ webgl: true });
  test.describe.configure({ mode: "serial" });
  test.beforeEach(() => {
    test.slow(Boolean(process.env.CI), "Sem placa de vídeo, cada quadro demora");
  });

  // Para provar que nada foi baixado, só resta dar tempo para que fosse.
  const DOWNLOAD_TIME = 1500;

  const openedScene = (page: Page) => {
    const scripts: Promise<string>[] = [];
    page.on("response", (response) => {
      if (response.request().resourceType() === "script") {
        scripts.push(response.text().catch(() => ""));
      }
    });
    return async () => (await Promise.all(scripts)).some((text) => text.includes("WebGLRenderer"));
  };

  test("a cena só é baixada quando a pessoa começa a usar a página", async ({ page }) => {
    await steadyFrames(page);
    const downloaded = openedScene(page);
    await page.goto("/");
    test.skip(!(await hasFastWebgl(page)), "Navegador de teste sem aceleração de vídeo");
    await page.waitForLoadState("networkidle");
    expect(await downloaded()).toBe(false);
    await firstGesture(page);
    await expect(page.locator("canvas")).toHaveAttribute("data-ready", "true", { timeout: 20_000 });
    expect(await downloaded()).toBe(true);
  });

  test("economia de dados não baixa a cena", async ({ page }) => {
    await page.addInitScript(() =>
      Object.defineProperty(navigator, "connection", { value: { saveData: true } }),
    );
    const downloaded = openedScene(page);
    await page.goto("/");
    await firstGesture(page);
    await page.getByRole("button", { name: "Acender" }).click();
    await expectLit(page, true);
    await page.waitForTimeout(DOWNLOAD_TIME);
    expect(await downloaded()).toBe(false);
  });

  // Lento, e tão lento que mal desenha.
  for (const delay of [60, 250]) {
    test(`aparelho lento (+${delay} ms) passa para as imagens`, async ({ page }) => {
      await page.addInitScript((delay) => {
        const original = window.requestAnimationFrame.bind(window);
        window.requestAnimationFrame = (callback) =>
          window.setTimeout(() => original(callback), delay);
      }, delay);
      await page.goto("/");
      test.skip(!(await hasFastWebgl(page)), "Navegador de teste sem aceleração de vídeo");
      const canvas = page.locator("canvas");
      // O 3D pode aparecer e sair entre duas checagens: aqui, cada mudança fica anotada.
      const changes = await canvas.evaluateHandle((element) => {
        const left: (string | null)[] = [];
        new MutationObserver((records) =>
          left.push(...records.map(({ oldValue }) => oldValue)),
        ).observe(element, { attributeFilter: ["data-ready"], attributeOldValue: true });
        return left;
      });
      await firstGesture(page);
      await expect.poll(() => changes.jsonValue(), { timeout: 40_000 }).toEqual(["false", "true"]);
      await expect(canvas).toHaveAttribute("data-ready", "false");
      await page.getByRole("button", { name: "Acender" }).click();
      await expectLit(page, true);

      const downloaded = openedScene(page);
      await page.reload();
      await firstGesture(page);
      await page.waitForTimeout(DOWNLOAD_TIME);
      // Na mesma visita, não baixa a cena de novo.
      expect(await downloaded()).toBe(false);
    });
  }

  test("perder o WebGL no meio do uso mantém a sala funcionando", async ({ page }) => {
    await steadyFrames(page);
    await page.goto("/");
    test.skip(!(await hasFastWebgl(page)), "Navegador de teste sem aceleração de vídeo");
    await firstGesture(page);
    const canvas = page.locator("canvas");
    await expect(canvas).toHaveAttribute("data-ready", "true", { timeout: 20_000 });
    await canvas.dispatchEvent("webglcontextlost");
    await expect(canvas).toHaveAttribute("data-ready", "false");
    await page.getByRole("button", { name: "Acender" }).click();
    await expectLit(page, true);
  });
});

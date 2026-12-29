import { expect, firstGesture, hasFastWebgl, test } from "./helpers";

test.use({ webgl: true });
// Cada teste abre uma cena de verdade: em paralelo, disputariam a placa de vídeo.
test.describe.configure({ mode: "serial" });

// Navegador de teste desenha devagar, e a loja trocaria a cena por imagens. Aqui
// interessa o comportamento do 3D, então os quadros chegam com 16 ms entre si.
// A troca por lentidão é testada em room-images.spec.ts.
test.beforeEach(({ page }) =>
  page.addInitScript(() => {
    const original = window.requestAnimationFrame.bind(window);
    let time = 0;
    window.requestAnimationFrame = (callback) => original(() => callback((time += 16)));
  }),
);

test("a cena aparece, acende ao toque e troca de peça", async ({ page }) => {
  await page.goto("/");
  test.skip(!(await hasFastWebgl(page)), "Navegador de teste sem aceleração de vídeo");
  await firstGesture(page);

  const canvas = page.locator("canvas");
  await expect(canvas).toHaveAttribute("data-ready", "true", { timeout: 20_000 });

  const box = await canvas.boundingBox();
  if (!box) throw new Error("Canvas sem tamanho");
  await canvas.click({ position: { x: box.width / 2, y: box.height * 0.5 } });
  await expect(page.getByRole("button", { name: "Apagar" })).toBeVisible();

  await page.getByRole("button", { name: "Lua", exact: true }).click();
  await expect(canvas).toHaveAccessibleName(/^Luminária Lua .* acesa$/);
});

test("a dica aponta para a peça e nunca passa da tela", async ({ page, isMobile }) => {
  test.skip(isMobile, "No celular, o botão Acender cumpre esse papel");
  await page.goto("/");
  test.skip(!(await hasFastWebgl(page)), "Navegador de teste sem aceleração de vídeo");
  await firstGesture(page);
  for (const width of [1024, 1280, 1920]) {
    await page.setViewportSize({ width, height: 800 });
    for (const [shape, hint] of [
      ["Cogumelo", "Puxe a cordinha"],
      ["Lua", "Toque no globo"],
    ] as const) {
      await page.getByRole("button", { name: shape, exact: true }).click();
      const text = page.getByText(hint);
      await expect(text).toBeVisible({ timeout: 20_000 });
      await expect
        .poll(async () => {
          const box = await text.boundingBox();
          return box !== null && box.x > 0 && box.x + box.width < width;
        })
        .toBe(true);
    }
  }
});

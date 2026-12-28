import type { Locator } from "@playwright/test";
import { expect, test } from "./helpers";

const litOpacity = (link: Locator) =>
  link
    .locator("picture")
    .last()
    .locator("..")
    .evaluate((lit) => getComputedStyle(lit).opacity);

test("passar o mouse ou focar acende a peça da coleção", async ({ page, isMobile }) => {
  test.skip(isMobile, "Sem mouse, vale a posição na tela");
  await page.goto("/");
  const link = page.getByRole("link", { name: /^Sino, manteiga/ });
  await link.scrollIntoViewIfNeeded();
  expect(await litOpacity(link)).toBe("0");
  await link.hover();
  await expect.poll(() => litOpacity(link)).toBe("1");
  await page.mouse.move(0, 0);
  await expect.poll(() => litOpacity(link)).toBe("0");
  await page.getByRole("link", { name: /^Cogumelo, anil/ }).focus();
  await page.keyboard.press("Tab");
  // O Safari só leva o Tab a links com a opção de acesso do sistema.
  if (await link.evaluate((element) => element.matches(":focus-visible"))) {
    await expect.poll(() => litOpacity(link)).toBe("1");
  }
});

test("no toque, acende a peça que chega ao meio da tela", async ({ page, isMobile }) => {
  test.skip(!isMobile, "Com mouse, vale o cursor");
  await page.goto("/");
  const link = page.getByRole("link", { name: /^Sino, manteiga/ });
  await link.evaluate((element) => element.scrollIntoView({ block: "center" }));
  await expect.poll(() => litOpacity(link)).toBe("1");
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect.poll(() => litOpacity(link)).toBe("0");
});

test("clicar leva a combinação para a sala", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: /^Lua, tomate/ }).click();
  const title = page.getByRole("heading", { level: 1 });
  await expect(title).toHaveText("Lua");
  await expect(title).toBeFocused();
  await expect(title).toBeInViewport();
  await expect(page).toHaveURL("/?forma=lua&esmalte=tomate");
  await expect(page.getByText("36 cm")).toBeAttached();
});

test("acender anoitece a página inteira", async ({ page }) => {
  await page.goto("/");
  const lightness = () =>
    page
      .locator("[data-lit]")
      .first()
      .evaluate((house) => {
        const canvas = document.createElement("canvas").getContext("2d", {
          willReadFrequently: true,
        });
        if (!canvas) throw new Error("Sem canvas 2D");
        canvas.fillStyle = getComputedStyle(house).backgroundColor;
        canvas.fillRect(0, 0, 1, 1);
        return Math.max(...canvas.getImageData(0, 0, 1, 1).data.slice(0, 3));
      });
  expect(await lightness()).toBeGreaterThan(180);
  await page.getByRole("button", { name: "Acender" }).click();
  await expect.poll(lightness).toBeLessThan(60);
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content", "#1d1230");
});

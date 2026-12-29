import { expect, type Page, test } from "@playwright/test";
import type { LampScene } from "../../src/scene/create-lamp-scene";

type Counters = { draws: number; buffers: number; textures: number; programs: number };

declare global {
  interface Window {
    gl: Counters;
    lamp: LampScene;
    taps: number;
  }
}

const manteiga = { body: "#f4c64e", wall: "#bda6d6" };
const anil = { body: "#22409c", wall: "#efc53f" };
let problems: string[];

// Sem placa de vídeo, o Chromium copia cada quadro para a tela e reclama da própria cópia.
const SOFTWARE_COPY_NOTICE = /GPU stall due to ReadPixels/;

test.beforeEach(async ({ page }) => {
  problems = [];
  page.on("console", (message) => {
    if (!["error", "warning"].includes(message.type())) return;
    if (!SOFTWARE_COPY_NOTICE.test(message.text())) problems.push(message.text());
  });
  page.on("pageerror", (error) => problems.push(error.message));

  // Conta o que a cena pede e devolve à placa de vídeo, sem depender de código interno.
  await page.addInitScript(() => {
    window.gl = { draws: 0, buffers: 0, textures: 0, programs: 0 };
    window.taps = 0;
    const context = WebGL2RenderingContext.prototype;
    const count = (method: keyof WebGL2RenderingContext, key: keyof Counters, step: number) => {
      const original = context[method] as (...args: unknown[]) => unknown;
      Object.defineProperty(context, method, {
        value(this: WebGL2RenderingContext, ...args: unknown[]) {
          window.gl[key] += step;
          return original.apply(this, args);
        },
      });
    };
    count("drawElements", "draws", 1);
    count("createBuffer", "buffers", 1);
    count("deleteBuffer", "buffers", -1);
    count("createTexture", "textures", 1);
    count("deleteTexture", "textures", -1);
    count("createProgram", "programs", 1);
    count("deleteProgram", "programs", -1);
  });
  await page.goto("");
  await page.waitForFunction(() => "openScene" in window);
  await page.evaluate(
    (glaze) =>
      new Promise<void>((resolve) => {
        window.lamp = window.openScene(
          { shape: "cogumelo", glaze, kelvin: 2700, lit: false },
          { onTap: () => window.taps++, onReady: resolve },
        );
      }),
    manteiga,
  );
  await settle(page);
});

test.afterEach(() => {
  expect(problems).toEqual([]);
});

const counters = (page: Page) => page.evaluate(() => ({ ...window.gl }));

/** Espera a cena parar de desenhar e devolve os contadores. */
async function settle(page: Page): Promise<Counters> {
  let before = await counters(page);
  await expect(async () => {
    await page.waitForTimeout(250);
    // Quadros lentos passam de 250 ms: sem contá-los, a cena pareceria parada entre dois.
    await page.evaluate(async () => {
      for (let frame = 0; frame < 3; frame++) await new Promise(requestAnimationFrame);
    });
    const now = await counters(page);
    const still = now.draws > 0 && now.draws === before.draws;
    before = now;
    expect(still).toBe(true);
  }).toPass({ timeout: 60_000 });
  return before;
}

test("para de desenhar quando nada muda e volta quando algo muda", async ({ page }) => {
  const still = await settle(page);
  await page.waitForTimeout(500);
  expect((await counters(page)).draws).toBe(still.draws);

  await page.evaluate(() => window.lamp.setLit(true));
  const lit = await settle(page);
  expect(lit.draws).toBeGreaterThan(still.draws);
});

test("não desenha fora da tela", async ({ page }) => {
  await page.addStyleTag({ content: "body{height:400vh}" });
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  const hidden = await settle(page);
  await page.evaluate((glaze) => {
    window.lamp.setLit(true);
    window.lamp.setGlaze(glaze);
  }, anil);
  await page.waitForTimeout(500);
  expect((await counters(page)).draws).toBe(hidden.draws);

  await page.evaluate(() => window.scrollTo(0, 0));
  expect((await settle(page)).draws).toBeGreaterThan(hidden.draws);
});

test("trocar de forma 50 vezes não acumula memória de vídeo", async ({ page }) => {
  // Uma volta completa, acesa e apagada, para os programas ficarem prontos.
  const cycle = (times: number) =>
    page.evaluate(async (times) => {
      const shapes = ["sino", "lua", "cogumelo"] as const;
      for (let index = 0; index < times; index++) {
        window.lamp.setShape(shapes[index % 3] ?? "sino");
        window.lamp.setLit(index % 2 === 0);
        await new Promise(requestAnimationFrame);
        await new Promise(requestAnimationFrame);
      }
    }, times);
  await cycle(6);
  const before = await settle(page);
  await cycle(48);
  const after = await settle(page);
  expect({ ...after, draws: 0 }).toEqual({ ...before, draws: 0 });
});

test("ao sair, devolve buffers e programas", async ({ page }) => {
  await page.evaluate(() => window.lamp.dispose());
  const { buffers, programs } = await counters(page);
  // Os dois shaders internos de sombra do Three.js só saem com o contexto.
  expect({ buffers, programs }).toEqual({ buffers: 0, programs: 2 });
});

test("recriar a cena no mesmo canvas não gera aviso", async ({ page }) => {
  await page.evaluate((glaze) => {
    window.lamp.dispose();
    window.lamp = window.openScene({ shape: "lua", glaze, kelvin: 4000, lit: true });
  }, anil);
  await settle(page);
});

test("toque aciona a luz, arrasto só gira a peça", async ({ page }) => {
  await page.mouse.click(900, 400);
  expect(await page.evaluate(() => window.taps)).toBe(1);

  await page.mouse.move(900, 400);
  await page.mouse.down();
  await page.mouse.move(1000, 400, { steps: 5 });
  await page.mouse.up();
  expect(await page.evaluate(() => window.taps)).toBe(1);
});

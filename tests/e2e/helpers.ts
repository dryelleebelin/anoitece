import AxeBuilder from "@axe-core/playwright";
import { test as base, expect, type Page } from "@playwright/test";

// Diagnóstico de desempenho do Firefox sobre texturas internas do Three.js.
const FIREFOX_TEXTURE_NOTICE =
  /WebGL warning: .* is incurring lazy initialization|After reporting 32, no further warnings/;

// O Next.js repõe as tags de pré-carga quando o endereço muda. As fontes já estão em uso.
const FIREFOX_FONT_NOTICE = /\.woff2” preloaded with link preload was not used/;

// O Playwright mede a página antes de ela terminar de carregar, e o Firefox reclama dele.
const FIREFOX_PLAYWRIGHT_NOTICE = /Layout was forced before .*debugger eval code/;

// Sem placa de vídeo, o Firefox avisa quando `hasFastWebgl` pergunta por ela.
const FIREFOX_PROBE_NOTICE = /Failed to create WebGL context: [^]*debugger eval code/;

type Options = {
  /** Os testes de interface rodam sem WebGL, que a loja precisa suportar. */
  webgl: boolean;
  cleanConsole: void;
};

/** Todo teste falha se a página escrever erro ou aviso no console. */
export const test = base.extend<Options>({
  webgl: [false, { option: true }],
  cleanConsole: [
    async ({ page, webgl }, use) => {
      const problems: string[] = [];
      page.on("console", (message) => {
        if (!["error", "warning"].includes(message.type())) return;
        if (webgl && FIREFOX_TEXTURE_NOTICE.test(message.text())) return;
        if (webgl && FIREFOX_PROBE_NOTICE.test(message.text())) return;
        if (FIREFOX_FONT_NOTICE.test(message.text())) return;
        if (FIREFOX_PLAYWRIGHT_NOTICE.test(message.text())) return;
        problems.push(message.text());
      });
      page.on("pageerror", (error) => problems.push(error.message));
      if (!webgl) {
        await page.addInitScript(() => {
          const original = HTMLCanvasElement.prototype.getContext;
          Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
            value(this: HTMLCanvasElement, type: string, options?: unknown) {
              return type === "webgl2" ? null : Reflect.apply(original, this, [type, options]);
            },
          });
        });
      }
      await use();
      expect(problems).toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };

/**
 * Navegador de teste desenha devagar, e a loja trocaria a cena por imagens. Onde interessa o
 * comportamento do 3D, os quadros chegam com 16 ms entre si.
 */
export const steadyFrames = (page: Page) =>
  page.addInitScript(() => {
    const original = window.requestAnimationFrame.bind(window);
    let time = 0;
    window.requestAnimationFrame = (callback) => original(() => callback((time += 16)));
  });

/** O CI não tem placa de vídeo, e lá a loja usa as imagens prontas, como deve. */
export const hasFastWebgl = (page: Page) =>
  page.evaluate(
    () =>
      document
        .createElement("canvas")
        .getContext("webgl2", { failIfMajorPerformanceCaveat: true }) !== null,
  );

export async function expectAccessible(page: Page) {
  // A transição de cor faria o axe medir um contraste que dura meio segundo.
  await page.evaluate(() =>
    Promise.allSettled(document.getAnimations().map((animation) => animation.finished)),
  );
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations).toEqual([]);
}

/** A cena só abre no primeiro gesto, e a página só o percebe depois de interativa. */
export async function firstGesture(page: Page) {
  // O React marca os elementos que assumiu. Os efeitos dele rodam logo em seguida.
  await page.waitForFunction(() => {
    const canvas = document.querySelector("canvas");
    return canvas !== null && Object.keys(canvas).some((key) => key.startsWith("__react"));
  });
  for (const x of [8, 16, 24, 32]) {
    await page.waitForTimeout(100);
    await page.mouse.move(x, 8);
  }
}

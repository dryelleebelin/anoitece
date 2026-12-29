import AxeBuilder from "@axe-core/playwright";
import { test as base, expect, type Page } from "@playwright/test";

// Diagnóstico de desempenho do Firefox sobre texturas internas do Three.js.
const FIREFOX_TEXTURE_NOTICE =
  /WebGL warning: .* is incurring lazy initialization|After reporting 32, no further warnings/;

// O Next.js repõe as tags de pré-carga quando o endereço muda. As fontes já estão em uso.
const FIREFOX_FONT_NOTICE = /\.woff2” preloaded with link preload was not used/;

// O Playwright mede a página antes de ela terminar de carregar, e o Firefox reclama dele.
const FIREFOX_PLAYWRIGHT_NOTICE = /Layout was forced before .*debugger eval code/;

/** O mesmo aviso no Safari e no Firefox, que não mostra o texto do erro ao Playwright. */
const CANCELLED_REFRESH =
  /^(Failed to fetch RSC payload for .*)?TypeError: Load failed$|^JSHandle@object$/;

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
      // Ao sair para o pagamento, o Safari e o Firefox cancelam a atualização que o Next.js
      // pede depois de gravar o cookie da sacola, e ele anota. Cada cancelamento perdoa um aviso.
      let cancelledRefreshes = 0;
      page.on("requestfailed", (request) => {
        const cancelled = /cancel|NS_BINDING_ABORTED/i.test(request.failure()?.errorText ?? "");
        if (cancelled && new URL(request.url()).searchParams.has("_rsc")) cancelledRefreshes += 1;
      });
      page.on("console", (message) => {
        if (!["error", "warning"].includes(message.type())) return;
        if (webgl && FIREFOX_TEXTURE_NOTICE.test(message.text())) return;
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
      const real = problems.filter(
        (text) => !CANCELLED_REFRESH.test(text) || cancelledRefreshes-- <= 0,
      );
      expect(real).toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };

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

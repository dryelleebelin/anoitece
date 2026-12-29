import type { Page } from "@playwright/test";
import sharp from "sharp";

type Rgb = [number, number, number];

function luminance(color: Rgb): number {
  const [r, g, b] = color.map((value) => {
    const share = value / 255;
    return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
  }) as Rgb;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: Rgb, b: Rgb): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (light + 0.05) / (dark + 0.05);
}

/**
 * Textos com menos contraste que a WCAG AA pede. O axe não avalia texto sobre imagem,
 * então aqui o fundo é lido da tela, com os textos escondidos, no pior ponto de cada um.
 * O `h1` fica de fora: é enorme, e a caixa dele encosta na peça sem que as letras encostem.
 */
export async function lowContrastTexts(page: Page): Promise<string[]> {
  await page.evaluate(() =>
    Promise.all(
      [...document.images]
        .filter((image) => image.getBoundingClientRect().top < innerHeight)
        .map((image) => image.decode().catch(() => undefined)),
    ),
  );
  const texts = await page.evaluate(() => {
    const found: { text: string; color: string; limit: number; box: DOMRect }[] = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      const parent = node.parentElement;
      const text = node.textContent?.trim();
      if (!parent || !text || parent.closest("script, style, h1, .visually-hidden")) continue;
      const style = getComputedStyle(parent);
      if (style.visibility === "hidden") continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      for (const box of range.getClientRects()) {
        if (box.width < 2 || box.top < 0 || box.bottom > innerHeight) continue;
        const limit = Number.parseFloat(style.fontSize) >= 24 ? 3 : 4.5;
        found.push({ text, color: style.color, limit, box: box.toJSON() as DOMRect });
      }
    }
    return found;
  });

  const hidden = await page.addStyleTag({ content: "body * { color: transparent !important }" });
  const { data, info } = await sharp(await page.screenshot({ scale: "css" }))
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  await hidden.evaluate((element) => element.parentNode?.removeChild(element));

  const problems: string[] = [];
  for (const { text, color, limit, box } of texts) {
    const ink = color
      .match(/[\d.]+/g)
      ?.slice(0, 3)
      .map(Number) as Rgb;
    let worst = Infinity;
    for (let y = Math.ceil(box.top); y < box.bottom; y += 2) {
      for (let x = Math.ceil(box.left); x < Math.min(info.width, box.right); x += 2) {
        const at = (y * info.width + x) * 3;
        worst = Math.min(worst, contrast(ink, [...data.subarray(at, at + 3)] as Rgb));
      }
    }
    if (worst < limit) problems.push(`${text}: ${worst.toFixed(2)}`);
  }
  return problems;
}

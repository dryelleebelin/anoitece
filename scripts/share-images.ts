// Gera as imagens de compartilhamento, a partir das imagens prontas da sala acesa.
// Roda no fim de `npm run images`. Precisa de internet para as fontes.
import { mkdir, readFile, rm } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import { photoPath, VIEWS } from "../src/features/lamp-image/files";
import { SHARE_SIZE, sharePath } from "../src/features/product/metadata";
import { seedCatalog } from "../src/server/catalog/seed";

const publicDir = fileURLToPath(new URL("../public", import.meta.url));
const { sala } = VIEWS;
/** Onde a peça fica na largura da imagem final, para sobrar parede para o nome. */
const LAMP_AT = 0.78;

await rm(path.join(publicDir, "images/compartilhar"), { recursive: true, force: true });
await mkdir(path.join(publicDir, "images/compartilhar"), { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: SHARE_SIZE });

for (const shape of seedCatalog.shapes) {
  for (const glaze of seedCatalog.glazes) {
    const photo = { shape: shape.id, glaze: glaze.id, lit: true };
    const room = await readFile(path.join(publicDir, photoPath(photo, "sala", 2400, "webp")));
    await page.setContent(`<!doctype html><html lang="pt-BR">
      <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Tenor+Sans&family=Instrument+Sans:wght@500&display=block">
      <style>
        body { margin: 0; height: 100vh; overflow: hidden; color: #fff1dd; position: relative }
        img { position: absolute; top: 0; height: 100% }
        div { position: absolute; left: 64px }
        .brand { top: 52px; font: 400 40px "Tenor Sans" }
        .name { bottom: 128px; font: 400 150px/.88 "Tenor Sans"; letter-spacing: -.035em }
        .kind { bottom: 60px; font: 500 30px "Instrument Sans" }
      </style>
      <img src="data:image/webp;base64,${room.toString("base64")}" alt="">
      <div class="brand">Anoitece</div>
      <div class="name">${shape.name}</div>
      <div class="kind">Luminária de cerâmica, esmalte ${glaze.name.toLowerCase()}</div>`);
    await page.evaluate(
      async ({ lampInImage, lampAt }) => {
        await document.fonts.ready;
        const image = document.querySelector("img");
        if (!image) return;
        await image.decode();
        image.style.left = `${lampAt * window.innerWidth - lampInImage * image.offsetWidth}px`;
      },
      { lampInImage: sala.left / sala.width, lampAt: LAMP_AT },
    );
    await page.screenshot({
      path: path.join(publicDir, sharePath({ shape: shape.id, glaze: glaze.id })),
      type: "jpeg",
      quality: 84,
    });
  }
}
await browser.close();

// Gera as imagens prontas: 3 formas, 4 esmaltes, acesa e apagada, em dois
// enquadramentos e dois tamanhos. Uso: npm run images
import { mkdir, rm, stat } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { LIGHT_RANGE } from "../src/domain/combination/combination";
import { FORMATS, photoPath, VIEWS, type ViewId } from "../src/features/lamp-image/files";
import { LAMP_ROOM, visibleUnits, WIDE } from "../src/scene/framing";
import { shapeSize } from "../src/scene/shapes";
import { seedCatalog } from "../src/server/catalog/seed";
import { openSceneBrowser } from "./scene-browser";

// Os degradês da parede formam faixas visíveis abaixo disso.
const QUALITY = 82;
/** No AVIF, 4 leva seis vezes mais tempo para ganhar poucos bytes. */
const EFFORT = { avif: 2, webp: 4 };
/** Posição da peça em uma tela de 1280 × 900, a mais próxima da referência. */
const LAMP_X = WIDE.lampRatio * (1280 / 900);

const { sala, retrato } = VIEWS;
const salaPixels = sala.widths[1] / sala.width;
const retratoPixels = retrato.widths[1] / retrato.width;

// Na sala, a câmera fica no centro da tela e a peça, à direita. A tela precisa ser
// larga o bastante para o corte alcançar a borda esquerda; a sobra da direita sai.
const salaHalf = (sala.left - LAMP_X) * salaPixels;
const screens = {
  sala: {
    width: Math.ceil(salaHalf * 2),
    height: Math.round(visibleUnits(WIDE) * salaPixels),
  },
  retrato: {
    width: retrato.widths[1],
    height: Math.round(retrato.height * retratoPixels),
  },
};

const session = await openSceneBrowser();
const publicDir = path.join(session.root, "public");
await rm(path.join(publicDir, "images/luminarias"), { recursive: true, force: true });
await mkdir(path.join(publicDir, "images/luminarias"), { recursive: true });
let bytes = 0;
let files = 0;

/** A captura segue enquanto as imagens anteriores são comprimidas. */
async function generate(view: ViewId, lit: boolean) {
  const encodings: Promise<void>[] = [];
  const viewport = screens[view];
  const page = await session.browser.newPage({ viewport });
  await page.goto(session.url);
  await page.waitForFunction(() => "captureScene" in window);

  for (const shape of seedCatalog.shapes) {
    for (const glaze of seedCatalog.glazes) {
      const baseY = retrato.above * retratoPixels;
      const stage =
        view === "retrato"
          ? {
              top: baseY - (shapeSize(shape.id).height + LAMP_ROOM.top) * retratoPixels,
              bottom: baseY + LAMP_ROOM.base * retratoPixels,
            }
          : null;
      await page.evaluate(({ state, view }) => window.captureScene(state, view), {
        state: {
          shape: shape.id,
          glaze: { body: glaze.body, wall: glaze.wall },
          kelvin: LIGHT_RANGE.initial,
          lit,
        },
        view: { lampX: LAMP_X, stage },
      });
      const frame = await page.screenshot();
      const image =
        view === "sala"
          ? sharp(frame).extract({
              left: 0,
              top: 0,
              width: Math.min(sala.widths[1], viewport.width),
              height: viewport.height,
            })
          : sharp(frame);
      const source = await image.png().toBuffer();
      encodings.push(
        ...VIEWS[view].widths.flatMap((width) =>
          FORMATS.map(async (format) => {
            const photo = { shape: shape.id, glaze: glaze.id, lit };
            const file = path.join(publicDir, photoPath(photo, view, width, format));
            await sharp(source)
              .resize({ width })
              .toFormat(format, { quality: QUALITY, effort: EFFORT[format] })
              .toFile(file);
            bytes += (await stat(file)).size;
            files++;
          }),
        ),
      );
    }
  }
  await Promise.all(encodings);
  await page.close();
}

await Promise.all([
  generate("sala", false),
  generate("sala", true),
  generate("retrato", false),
  generate("retrato", true),
]);
await session.close();
console.log(`${files} imagens, ${(bytes / 1024 / 1024).toFixed(1)} MB no total`);

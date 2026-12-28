// Compara a luz da cena com o protótipo, no mesmo estado, e grava os pares lado a lado.
// Uso: npm run compare:light [largura] [altura]
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import sharp from "sharp";
import type { ShapeId } from "../src/scene/shapes";
import { openSceneBrowser } from "./scene-browser.ts";

const width = Number(process.argv[2] ?? 1280);
const height = Number(process.argv[3] ?? 900);
const shapes: ShapeId[] = ["cogumelo", "sino", "lua"];
const glazes = [
  { id: "manteiga", body: "#f4c64e", wall: "#bda6d6" },
  { id: "tomate", body: "#d92f1c", wall: "#f3b9bd" },
  { id: "anil", body: "#22409c", wall: "#efc53f" },
  { id: "leite", body: "#f2ead9", wall: "#7f9fd4" },
];
// Todas as formas em Manteiga, e todos os esmaltes no Cogumelo.
const cases = [
  ...shapes.map((_, shape) => ({ shape, glaze: 0 })),
  ...[1, 2, 3].map((glaze) => ({ shape: 0, glaze })),
].flatMap((item) => [false, true].map((lit) => ({ ...item, lit })));

const session = await openSceneBrowser();
const output = path.join(session.root, "test-results", "luz", `${width}x${height}`);
await mkdir(output, { recursive: true });
const viewport = { width, height };

const [reference, current] = await Promise.all([
  session.browser.newPage({ viewport }),
  session.browser.newPage({ viewport }),
]);
current.on("console", (message) => {
  if (message.type() !== "debug") console.log("cena:", message.text());
});
current.on("pageerror", (error) => console.log("cena:", error.message));
await reference.goto(pathToFileURL(path.join(session.root, "referencia/prototipo.html")).href);
await reference.waitForSelector("#gr img");
await reference.addStyleTag({
  content: "nav,.nome,.pe,.dica{visibility:hidden!important}.sala{height:100vh!important}",
});
await current.goto(session.url);
await current.waitForFunction(() => "openScene" in window);

/** Reduz a imagem a uma grade de 16 × 9: ignora bordas e preserva onde a luz está. */
const grid = (image: Buffer) =>
  sharp(image).removeAlpha().resize(16, 9, { fit: "fill", kernel: "cubic" }).raw().toBuffer();
const average = (values: Iterable<number>) => {
  const list = [...values];
  return list.reduce((sum, value) => sum + value, 0) / list.length;
};

const rows = [];
for (const { shape, glaze, lit } of cases) {
  const colors = glazes[glaze];
  const id = shapes[shape];
  if (!colors || !id) continue;
  const name = `${id}-${colors.id}-${lit ? "acesa" : "apagada"}`;

  await reference.evaluate(
    ({ shape, glaze, lit }) => {
      document.querySelectorAll<HTMLButtonElement>("#fo button")[shape]?.click();
      document.querySelectorAll<HTMLButtonElement>("#co button")[glaze]?.click();
      if (document.body.classList.contains("on") !== lit) {
        document.querySelector<HTMLCanvasElement>("#c")?.click();
      }
    },
    { shape, glaze, lit },
  );
  await current.evaluate(
    ({ id, body, wall, lit }) => {
      const store = window as Window & { active?: { dispose(): void } };
      store.active?.dispose();
      store.active = window.openScene(
        // O controle do protótipo começa em 0,25, que equivale a 2650 K.
        { shape: id, glaze: { body, wall }, kelvin: 2650, lit },
        { reducedMotion: true },
      );
    },
    { id, body: colors.body, wall: colors.wall, lit },
  );
  await reference.waitForTimeout(2200);

  const [before, after] = await Promise.all([reference.screenshot(), current.screenshot()]);
  const [a, b] = await Promise.all([grid(before), grid(after)]);
  const deltas = Array.from(a, (value, index) => Math.abs(value - (b[index] ?? 0)));
  rows.push({
    caso: name,
    "diferença média": Number(average(deltas).toFixed(1)),
    "maior região": Math.max(...deltas),
    "brilho referência": Math.round(average(a)),
    "brilho atual": Math.round(average(b)),
  });
  await sharp({ create: { width: width * 2, height, channels: 3, background: "#000" } })
    .composite([
      { input: before, left: 0, top: 0 },
      { input: after, left: width, top: 0 },
    ])
    .png()
    .toFile(path.join(output, `${name}.png`));
}
console.table(rows);
await session.close();

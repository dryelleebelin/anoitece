// Gera o favicon.ico a partir do icon.svg, para quem pede /favicon.ico direto.
// Roda no fim de `npm run images`.
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const SIZES = [16, 32, 48];
const HEADER = 6;
const ENTRY = 16;

const appDir = new URL("../src/app/", import.meta.url);
const svg = await readFile(fileURLToPath(new URL("icon.svg", appDir)));
const images = await Promise.all(
  SIZES.map((size) => sharp(svg, { density: 300 }).resize(size).ensureAlpha().png().toBuffer()),
);

const directory = Buffer.alloc(HEADER + ENTRY * SIZES.length);
directory.writeUInt16LE(1, 2); // tipo: ícone
directory.writeUInt16LE(SIZES.length, 4);
let offset = directory.length;
images.forEach((image, index) => {
  const entry = HEADER + ENTRY * index;
  const size = SIZES[index] ?? 0;
  directory.writeUInt8(size, entry);
  directory.writeUInt8(size, entry + 1);
  directory.writeUInt16LE(1, entry + 4); // planos de cor
  directory.writeUInt16LE(32, entry + 6); // bits por pixel
  directory.writeUInt32LE(image.length, entry + 8);
  directory.writeUInt32LE(offset, entry + 12);
  offset += image.length;
});
await writeFile(
  fileURLToPath(new URL("favicon.ico", appDir)),
  Buffer.concat([directory, ...images]),
);

import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import { createServer } from "vite";

/** Sobe a página da cena e um Chromium com aceleração de vídeo. */
export async function openSceneBrowser() {
  const root = fileURLToPath(new URL("..", import.meta.url));
  const server = await createServer({
    configFile: path.join(root, "scripts/scene-page/vite.config.ts"),
    logLevel: "error",
  });
  await server.listen();
  const address = server.httpServer?.address();
  if (!address || typeof address === "string") throw new Error("Servidor sem porta");
  const browser = await chromium.launch({
    channel: "chromium",
    args: ["--enable-gpu", "--ignore-gpu-blocklist"],
  });
  return {
    root,
    browser,
    url: `http://127.0.0.1:${address.port}/scripts/scene-page/index.html`,
    async close() {
      await browser.close();
      await server.close();
    },
  };
}

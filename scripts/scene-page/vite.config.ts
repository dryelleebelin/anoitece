import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

export default defineConfig({
  root: fileURLToPath(new URL("../..", import.meta.url)),
  // Sem pasta pública: os scripts gravam nela enquanto o servidor roda.
  publicDir: false,
  server: { host: "127.0.0.1" },
  optimizeDeps: { entries: ["scripts/scene-page/index.html"] },
});

import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: {
    projects: [
      { extends: true, test: { name: "unidade", include: ["src/**/*.test.ts"] } },
      {
        extends: true,
        test: {
          name: "banco",
          include: ["tests/db/**/*.test.ts"],
          globalSetup: "tests/db/global-setup.ts",
          // Todos usam o mesmo banco.
          fileParallelism: false,
        },
      },
    ],
    coverage: {
      provider: "v8",
      include: ["src/domain/**/*.ts"],
      thresholds: { "src/domain/**/*.ts": { lines: 90, perFile: true } },
    },
  },
});

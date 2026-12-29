import { defineConfig, devices } from "@playwright/test";
import { SHOP_URL, SIMULATOR } from "./tests/stripe/sessions";

const sceneURL = "http://127.0.0.1:3101/scripts/scene-page/index.html";
// O Chromium completo, e não a versão reduzida, para o WebGL usar a placa de vídeo.
const chromiumWithGpu = {
  channel: "chromium",
  launchOptions: {
    args: ["--enable-gpu", "--ignore-gpu-blocklist", "--enable-unsafe-swiftshader"],
  },
};

export default defineConfig({
  testDir: "tests",
  fullyParallel: true,
  // Mais que isso, os navegadores disputam a placa de vídeo e os quadros param.
  workers: 3,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: { baseURL: SHOP_URL, locale: "pt-BR", trace: "retain-on-failure" },
  projects: [
    {
      name: "cena",
      testDir: "tests/scene",
      // Sem placa de vídeo, como no CI, o WebGL roda por software e demora mais.
      timeout: 180_000,
      workers: process.env.CI ? 1 : undefined,
      use: {
        ...devices["Desktop Chrome"],
        ...chromiumWithGpu,
        baseURL: sceneURL,
      },
    },
    {
      name: "chromium",
      testDir: "tests/e2e",
      use: { ...devices["Desktop Chrome"], ...chromiumWithGpu },
    },
    { name: "firefox", testDir: "tests/e2e", use: devices["Desktop Firefox"] },
    { name: "webkit", testDir: "tests/e2e", use: devices["Desktop Safari"] },
    {
      name: "chromium-celular",
      testDir: "tests/e2e",
      use: { ...devices["Pixel 7"], ...chromiumWithGpu },
    },
    { name: "webkit-celular", testDir: "tests/e2e", use: devices["iPhone 14"] },
  ],
  webServer: [
    {
      command: `npm run start -- --port ${new URL(SHOP_URL).port}`,
      url: SHOP_URL,
      // Uma loja já aberta pode estar ligada à Stripe, e não ao simulador.
      reuseExistingServer: false,
      env: {
        STRIPE_SECRET_KEY: SIMULATOR.secretKey,
        STRIPE_WEBHOOK_SECRET: SIMULATOR.webhookSecret,
        STRIPE_API_URL: SIMULATOR.url,
      },
    },
    {
      command: "npx tsx tests/stripe/start.ts",
      port: SIMULATOR.port,
      reuseExistingServer: !process.env.CI,
    },
    {
      command: "npx vite --config scripts/scene-page/vite.config.ts --port 3101 --strictPort",
      url: sceneURL,
      reuseExistingServer: !process.env.CI,
    },
  ],
});

import { spawn } from "node:child_process";
import { expect, test } from "@playwright/test";

/** Tenta subir a loja com outra chave e devolve como o processo terminou. */
function start(key: string) {
  return new Promise<{ code: number | null; output: string }>((resolve) => {
    const child = spawn(
      process.execPath,
      ["node_modules/next/dist/bin/next", "start", "--port", "3199"],
      { env: { ...process.env, STRIPE_SECRET_KEY: key, STRIPE_WEBHOOK_SECRET: "whsec_x" } },
    );
    let output = "";
    child.stdout.on("data", (chunk) => (output += String(chunk)));
    child.stderr.on("data", (chunk) => (output += String(chunk)));
    child.on("exit", (code) => resolve({ code, output }));
  });
}

test("a loja não inicia sem uma chave de teste da Stripe", async ({}, { project }) => {
  test.skip(project.name !== "chromium", "Não depende do navegador");
  for (const key of ["", "sk_live_exemplo"]) {
    const { code, output } = await start(key);
    expect(code).toBe(1);
    expect(output).toContain("A loja não iniciou.");
    expect(output).not.toContain("sk_live_exemplo");
  }
});

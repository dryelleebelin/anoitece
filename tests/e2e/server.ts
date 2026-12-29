import { spawn } from "node:child_process";
import { SIMULATOR } from "../stripe/sessions";

/** Sobe outra loja, com outro ambiente, sem tocar na que os testes compartilham. */
export function startShop(port: number, env: Record<string, string>) {
  const child = spawn(
    process.execPath,
    ["node_modules/next/dist/bin/next", "start", "--port", String(port)],
    {
      env: {
        ...process.env,
        STRIPE_SECRET_KEY: SIMULATOR.secretKey,
        STRIPE_WEBHOOK_SECRET: SIMULATOR.webhookSecret,
        ...env,
      },
    },
  );
  let output = "";
  const listen = (stream: NodeJS.ReadableStream) =>
    stream.on("data", (chunk) => (output += String(chunk)));
  listen(child.stdout);
  listen(child.stderr);
  const ended = new Promise<{ code: number | null; output: string }>((resolve) =>
    child.on("exit", (code) => resolve({ code, output })),
  );
  return { ended, stop: () => child.kill() };
}

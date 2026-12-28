import { readPaymentConfig } from "./config";

/** Encerra o processo: melhor a loja fora do ar do que uma cobrança de verdade. */
export function requireTestKey() {
  try {
    readPaymentConfig(process.env);
  } catch (error) {
    console.error(`A loja não iniciou. ${(error as Error).message}`);
    process.exit(1);
  }
}

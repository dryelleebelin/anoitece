import { describe, expect, it } from "vitest";
import { readPaymentConfig } from "./config";

const valid = { STRIPE_SECRET_KEY: "sk_test_exemplo", STRIPE_WEBHOOK_SECRET: "whsec_exemplo" };

describe("readPaymentConfig", () => {
  it("aceita chave de teste", () => {
    expect(readPaymentConfig(valid)).toEqual({
      secretKey: "sk_test_exemplo",
      webhookSecret: "whsec_exemplo",
    });
  });

  it("aceita chave de teste restrita, que tem menos permissões", () => {
    const secretKey = "rk_test_exemplo";
    expect(readPaymentConfig({ ...valid, STRIPE_SECRET_KEY: secretKey }).secretKey).toBe(secretKey);
  });

  it.each([undefined, "", "sk_live_exemplo", "rk_live_exemplo", "pk_test_exemplo", " sk_test_x"])(
    "recusa a chave %j",
    (key) => {
      expect(() => readPaymentConfig({ ...valid, STRIPE_SECRET_KEY: key })).toThrow(/sk_test_/);
    },
  );

  it("não repete a chave recusada na mensagem", () => {
    const attempt = () => readPaymentConfig({ ...valid, STRIPE_SECRET_KEY: "sk_live_segredo" });
    expect(attempt).not.toThrow(/segredo/);
  });

  it("exige o segredo do webhook", () => {
    expect(() => readPaymentConfig({ ...valid, STRIPE_WEBHOOK_SECRET: "" })).toThrow(/whsec_/);
  });

  it("só troca o endereço da Stripe por um simulador desta máquina", () => {
    const at = (url: string) => readPaymentConfig({ ...valid, STRIPE_API_URL: url });
    expect(at("http://127.0.0.1:3102").simulator).toEqual({
      protocol: "http",
      host: "127.0.0.1",
      port: "3102",
    });
    expect(() => at("https://exemplo.com")).toThrow(/STRIPE_API_URL/);
    expect(() => at("http://127.0.0.1.exemplo.com:80")).toThrow(/STRIPE_API_URL/);
  });
});

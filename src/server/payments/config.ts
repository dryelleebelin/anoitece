export type PaymentConfig = {
  secretKey: string;
  webhookSecret: string;
  simulator?: { protocol: "http"; host: string; port: string };
};

/** Este projeto nunca cobra de verdade: sem chave de teste, ele não funciona. */
export function readPaymentConfig(env: Record<string, string | undefined>): PaymentConfig {
  const secretKey = env.STRIPE_SECRET_KEY ?? "";
  if (!/^(sk|rk)_test_/.test(secretKey)) {
    throw new Error(
      "STRIPE_SECRET_KEY precisa ser uma chave de teste, que começa com sk_test_ ou rk_test_. Veja .env.example.",
    );
  }
  const webhookSecret = env.STRIPE_WEBHOOK_SECRET ?? "";
  if (!webhookSecret.startsWith("whsec_")) {
    throw new Error("STRIPE_WEBHOOK_SECRET precisa começar com whsec_. Veja .env.example.");
  }
  if (!env.STRIPE_API_URL) return { secretKey, webhookSecret };

  const { protocol, hostname, port } = new URL(env.STRIPE_API_URL);
  if (protocol !== "http:" || !["127.0.0.1", "localhost"].includes(hostname)) {
    throw new Error("STRIPE_API_URL só pode apontar para o simulador local dos testes.");
  }
  return { secretKey, webhookSecret, simulator: { protocol: "http", host: hostname, port } };
}

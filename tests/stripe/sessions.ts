import { randomUUID } from "node:crypto";
import Stripe from "stripe";

/** Porta só dos testes, para não disputar com a loja aberta nesta máquina. */
export const SHOP_URL = "http://localhost:3110";

/** Valores que só existem neste simulador. Não são chaves de nenhuma conta. */
export const SIMULATOR = {
  port: 3102,
  url: "http://127.0.0.1:3102",
  secretKey: "sk_test_simulador",
  webhookSecret: "whsec_simulador",
};

export type FakeSession = Pick<
  Stripe.Checkout.Session,
  | "id"
  | "object"
  | "amount_total"
  | "client_reference_id"
  | "currency"
  | "livemode"
  | "payment_status"
  | "status"
  | "success_url"
  | "cancel_url"
  | "url"
>;

const { webhooks } = new Stripe(SIMULATOR.secretKey);

/** Um aviso como o da Stripe, assinado pela biblioteca oficial. */
export function signedEvent(
  type: string,
  session: FakeSession,
  { id = `evt_${randomUUID()}`, secret = SIMULATOR.webhookSecret } = {},
) {
  // A Stripe manda os dados de quem pagou. O teste confere que eles não são guardados.
  const object = { ...session, customer_details: { name: "Ana Teste", email: "ana@exemplo.com" } };
  const body = JSON.stringify({ id, object: "event", type, data: { object } });
  return { body, signature: webhooks.generateTestHeaderString({ payload: body, secret }) };
}

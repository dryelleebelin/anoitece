import { eq } from "drizzle-orm";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll } from "vitest";
import { reviewKey } from "@/domain/cart/cart";
import { addItem, loadCart } from "@/server/cart/cart";
import type { Database } from "@/server/db/client";
import { orders } from "@/server/db/schema";
import { startCheckout } from "@/server/payments/checkout";
import { createStripe } from "@/server/payments/stripe";
import { type FakeSession, SIMULATOR } from "../stripe/sessions";
import { startSimulator } from "../stripe/simulator";

export const cogumelo = { shape: "cogumelo", glaze: "manteiga", kelvin: 2700 };
export const ORIGIN = "http://loja.test";

/** Uma Stripe simulada, sem webhook: cada teste entrega os avisos que quiser. */
export function testPayments(db: Database) {
  let server: Server;
  beforeAll(async () => {
    server = await startSimulator(0);
  });
  afterAll(() => server.close());

  const connect = (secretKey = SIMULATOR.secretKey) =>
    createStripe({
      secretKey,
      webhookSecret: SIMULATOR.webhookSecret,
      simulator: {
        protocol: "http",
        host: "127.0.0.1",
        port: String((server.address() as AddressInfo).port),
      },
    });

  async function cartWith(...items: (typeof cogumelo)[]) {
    let cartId: string | null = null;
    for (const item of items) ({ cartId } = await addItem(db, cartId, item));
    if (!cartId) throw new Error("Sacola não criada");
    return cartId;
  }

  /** O que a pessoa vê na confirmação, com a sacola e os preços de agora. */
  const review = async (cartId: string) => reviewKey(await loadCart(db, cartId));

  /** Leva a sacola até a página de pagamento e devolve o pedido e a sessão aberta. */
  async function checkout(cartId: string) {
    const stripe = connect();
    const result = await startCheckout(db, stripe, cartId, await review(cartId), ORIGIN);
    if ("error" in result) throw new Error(result.error);
    const [order] = await db.select().from(orders).where(eq(orders.status, "pending"));
    if (!order?.stripeSessionId) throw new Error("Pedido sem sessão");
    const session = await stripe.checkout.sessions.retrieve(order.stripeSessionId);
    return { order, session: session as FakeSession, url: result.url };
  }

  return { connect, cartWith, review, checkout };
}

import type Stripe from "stripe";
import { type OrderStatus, readPayment } from "@/domain/order/order";
import type { Database } from "@/server/db/client";
import {
  attachSession,
  CartChangedError,
  createOrder,
  findOrder,
  lockOrder,
  type Order,
  pendingOrders,
  PendingOrderError,
  settle,
} from "@/server/order/orders";
import { openSession, snapshot } from "./stripe";

export type CheckoutError = "empty" | "changed" | "busy" | "payment";
export type CheckoutResult = { url: string } | { error: CheckoutError };

export async function startCheckout(
  db: Database,
  stripe: Stripe,
  cartId: string,
  reviewed: string,
  origin: string,
): Promise<CheckoutResult> {
  // Quem voltou da Stripe sem pagar e tenta de novo não pode ficar com duas cobranças abertas.
  for (const { token } of await pendingOrders(db, cartId)) {
    try {
      const status = await cancelOrder(db, stripe, token);
      // O pagamento tinha passado e a pessoa não viu: mostra o pedido pago.
      if (status === "paid") return { url: `${origin}/pedido/${token}` };
    } catch {
      return { error: "payment" };
    }
  }

  let order: Order | null;
  try {
    order = await createOrder(db, cartId, reviewed);
  } catch (error) {
    if (error instanceof PendingOrderError) return { error: "busy" };
    if (error instanceof CartChangedError) return { error: "changed" };
    throw error;
  }
  if (!order) return { error: "empty" };

  try {
    const session = await openSession(stripe, order, origin);
    if (session.livemode || !session.url) throw new Error("Sessão de pagamento inválida");
    if (await attachSession(db, order.id, session.id)) return { url: session.url };
    await stripe.checkout.sessions.expire(session.id);
    return { error: "busy" };
  } catch (error) {
    // Ninguém recebeu o endereço dessa sessão, então o pedido não pode mais ser pago.
    console.error("A sessão de pagamento não abriu:", (error as Error).message);
    await cancelUnopened(db, order.token);
    return { error: "payment" };
  }
}

const cancelUnopened = (db: Database, token: string) =>
  db.transaction(async (tx) => {
    const order = await lockOrder(tx, { token });
    if (order) await settle(tx, order, "canceled");
  });

/** O que a página do pedido mostra. `open` e `confirming` são um pedido ainda pendente. */
export type PaymentState =
  { status: Exclude<OrderStatus, "pending"> | "confirming" } | { status: "open"; url: string };

/** Pergunta à Stripe, sem depender de o aviso ter chegado. */
export async function checkOrder(
  db: Database,
  stripe: Stripe,
  token: string,
): Promise<PaymentState | null> {
  const order = await findOrder(db, token);
  if (!order) return null;
  if (order.status !== "pending") return { status: order.status };
  if (!order.stripeSessionId) return { status: "confirming" };

  const session = await stripe.checkout.sessions.retrieve(order.stripeSessionId);
  const reading = readPayment(snapshot(session), order.totalCents);
  if (reading === "open" && session.url) return { status: "open", url: session.url };
  if (reading !== "paid" && reading !== "expired") return { status: "confirming" };
  return db.transaction(async (tx) => {
    const locked = await lockOrder(tx, { token });
    const status = locked ? await settle(tx, locked, reading) : reading;
    return { status: status === "pending" ? "confirming" : status };
  });
}

/**
 * Encerra a sessão na Stripe antes de marcar o pedido: depois disso ninguém consegue
 * pagar um pedido cancelado. O pedido fica travado enquanto isso, para o aviso de
 * sessão encerrada não chegar na frente e registrar "expirado".
 */
export async function cancelOrder(
  db: Database,
  stripe: Stripe,
  token: string,
): Promise<OrderStatus | null> {
  return db.transaction(async (tx) => {
    const order = await lockOrder(tx, { token });
    if (!order) return null;
    if (order.status !== "pending") return order.status;
    if (!order.stripeSessionId) return settle(tx, order, "canceled");
    try {
      await stripe.checkout.sessions.expire(order.stripeSessionId);
      return await settle(tx, order, "canceled");
    } catch (error) {
      // A Stripe recusa encerrar o que já terminou. Aí vale o que ela diz que aconteceu.
      const session = await stripe.checkout.sessions.retrieve(order.stripeSessionId);
      const reading = readPayment(snapshot(session), order.totalCents);
      if (reading === "paid" || reading === "expired") return settle(tx, order, reading);
      throw error;
    }
  });
}

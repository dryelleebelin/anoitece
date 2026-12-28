import type Stripe from "stripe";
import { readPayment } from "@/domain/order/order";
import type { Database } from "@/server/db/client";
import { stripeEvents } from "@/server/db/schema";
import { lockOrder, settle } from "@/server/order/orders";
import { snapshot } from "./stripe";

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

type Delivery = { body: string; signature: string | null };

/** Responde o código HTTP. Um erro inesperado sobe, e a Stripe tenta de novo mais tarde. */
export async function receiveWebhook(
  db: Database,
  { stripe, webhookSecret }: { stripe: Stripe; webhookSecret: string },
  { body, signature }: Delivery,
): Promise<200 | 400> {
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(body, signature ?? "", webhookSecret);
  } catch {
    return 400;
  }
  await applyEvent(db, event);
  return 200;
}

async function applyEvent(db: Database, event: Stripe.Event) {
  if (
    event.type !== "checkout.session.completed" &&
    event.type !== "checkout.session.async_payment_succeeded" &&
    event.type !== "checkout.session.expired"
  ) {
    return;
  }
  const session = event.data.object;

  await db.transaction(async (tx) => {
    // Se o mesmo evento chega em paralelo, o segundo espera aqui o primeiro terminar.
    // Se o primeiro falhar, tudo se desfaz e o segundo faz o trabalho.
    const [first] = await tx
      .insert(stripeEvents)
      .values({ id: event.id, type: event.type })
      .onConflictDoNothing()
      .returning();
    if (!first) return;

    // A mesma conta da Stripe pode avisar sobre compras de outro projeto.
    const orderId = session.client_reference_id;
    if (!orderId || !UUID.test(orderId)) return;
    const order = await lockOrder(tx, { id: orderId });
    if (!order || order.stripeSessionId !== session.id) return;

    const reading = readPayment(snapshot(session), order.totalCents);
    if (reading === "paid" || reading === "expired") await settle(tx, order, reading);
    if (reading === "mismatch") {
      console.error(`Pagamento diferente do pedido ${order.id}, evento ${event.id}`);
    }
  });
}

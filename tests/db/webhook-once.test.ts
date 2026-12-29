import { eq } from "drizzle-orm";
import { expect, it } from "vitest";
import { reviewKey } from "@/domain/cart/cart";
import { addItem, loadCart } from "@/server/cart/cart";
import { orders, stripeEvents } from "@/server/db/schema";
import { attachSession, createOrder } from "@/server/order/orders";
import { createStripe } from "@/server/payments/stripe";
import { receiveWebhook } from "@/server/payments/webhook";
import { type FakeSession, signedEvent, SIMULATOR } from "../stripe/sessions";
import { testDatabase } from "./database";

const db = testDatabase();
const { secretKey, webhookSecret } = SIMULATOR;
const payments = { stripe: createStripe({ secretKey, webhookSecret }), webhookSecret };

async function paidSession() {
  const item = { shape: "cogumelo", glaze: "manteiga", kelvin: 2700 };
  const { cartId } = await addItem(db, null, item);
  if (!cartId) throw new Error("Sacola não criada");
  await addItem(db, cartId, item);
  const order = await createOrder(db, cartId, reviewKey(await loadCart(db, cartId)));
  if (!order) throw new Error("Pedido não criado");
  await attachSession(db, order.id, "cs_test_unica");
  // Uma unidade a mais depois do pedido: se o pagamento valesse duas vezes, ela sumiria.
  await addItem(db, cartId, item);
  const session: FakeSession = {
    id: "cs_test_unica",
    object: "checkout.session",
    amount_total: order.totalCents,
    client_reference_id: order.id,
    currency: "brl",
    livemode: false,
    payment_status: "paid",
    status: "complete",
    success_url: null,
    cancel_url: null,
    url: null,
  };
  return { cartId, order, session };
}

async function expectPaidOnce({ cartId, order }: Awaited<ReturnType<typeof paidSession>>) {
  expect(await db.select({ status: orders.status }).from(orders)).toEqual([{ status: "paid" }]);
  expect(await db.$count(orders, eq(orders.id, order.id))).toBe(1);
  expect(await loadCart(db, cartId)).toMatchObject([{ quantity: 1 }]);
}

it("o mesmo evento três vezes seguidas confirma uma vez só", async () => {
  const purchase = await paidSession();
  const event = signedEvent("checkout.session.completed", purchase.session, { id: "evt_1" });
  for (let i = 0; i < 3; i++) expect(await receiveWebhook(db, payments, event)).toBe(200);
  await expectPaidOnce(purchase);
  expect(await db.$count(stripeEvents)).toBe(1);
});

it("o mesmo evento três vezes em paralelo confirma uma vez só", async () => {
  const purchase = await paidSession();
  const event = signedEvent("checkout.session.completed", purchase.session, { id: "evt_1" });
  const answers = await Promise.all([1, 2, 3].map(() => receiveWebhook(db, payments, event)));
  expect(answers).toEqual([200, 200, 200]);
  await expectPaidOnce(purchase);
  expect(await db.$count(stripeEvents)).toBe(1);
});

it("dois eventos diferentes sobre o mesmo pagamento também confirmam uma vez só", async () => {
  const purchase = await paidSession();
  await Promise.all([
    receiveWebhook(db, payments, signedEvent("checkout.session.completed", purchase.session)),
    receiveWebhook(
      db,
      payments,
      signedEvent("checkout.session.async_payment_succeeded", purchase.session),
    ),
  ]);
  await expectPaidOnce(purchase);
});

it("se a confirmação falha no meio, o evento não fica marcado e vale na nova tentativa", async () => {
  const purchase = await paidSession();
  const event = signedEvent("checkout.session.completed", purchase.session, { id: "evt_1" });
  const failing = new Proxy(db, {
    get: (target, key, receiver) =>
      key === "transaction"
        ? (work: Parameters<typeof db.transaction>[0]) =>
            target.transaction(async (tx) => {
              await work(tx);
              throw new Error("Banco caiu");
            })
        : (Reflect.get(target, key, receiver) as unknown),
  });
  await expect(receiveWebhook(failing, payments, event)).rejects.toThrow("Banco caiu");
  expect(await db.$count(stripeEvents)).toBe(0);
  expect(await receiveWebhook(db, payments, event)).toBe(200);
  await expectPaidOnce(purchase);
});

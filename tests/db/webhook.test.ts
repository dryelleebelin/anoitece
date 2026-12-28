import { sql } from "drizzle-orm";
import { describe, expect, it, vi } from "vitest";
import { addItem, loadCart } from "@/server/cart/cart";
import { orderItems, orders, stripeEvents } from "@/server/db/schema";
import { findOrder } from "@/server/order/orders";
import { cancelOrder } from "@/server/payments/checkout";
import { receiveWebhook } from "@/server/payments/webhook";
import { type FakeSession, signedEvent, SIMULATOR } from "../stripe/sessions";
import { testDatabase } from "./database";
import { cogumelo, testPayments } from "./payments";

const db = testDatabase();
const { connect, cartWith, checkout } = testPayments(db);
const statusOf = async (token: string) => (await findOrder(db, token))?.status;

const deliver = (delivery: { body: string; signature: string | null }) =>
  receiveWebhook(db, { stripe: connect(), webhookSecret: SIMULATOR.webhookSecret }, delivery);

const paid = (session: FakeSession): FakeSession => ({
  ...session,
  status: "complete",
  payment_status: "paid",
});

describe("webhook", () => {
  it("confirma o pagamento e tira da sacola só o que foi pago", async () => {
    const cartId = await cartWith(cogumelo);
    const { order, session } = await checkout(cartId);
    await addItem(db, cartId, cogumelo);
    await addItem(db, cartId, { ...cogumelo, shape: "lua" });
    expect(await deliver(signedEvent("checkout.session.completed", paid(session)))).toBe(200);
    expect(await statusOf(order.token)).toBe("paid");
    expect(await loadCart(db, cartId)).toMatchObject([
      { shapeId: "cogumelo", quantity: 1 },
      { shapeId: "lua", quantity: 1 },
    ]);
  });

  it("assinatura inválida responde 400 e não altera nada", async () => {
    const { order, session } = await checkout(await cartWith(cogumelo));
    const event = signedEvent("checkout.session.completed", paid(session));
    const forged = signedEvent("checkout.session.completed", paid(session), {
      secret: "whsec_outra",
    });
    expect(await deliver(forged)).toBe(400);
    expect(await deliver({ ...event, signature: null })).toBe(400);
    expect(await deliver({ ...event, body: event.body.replace("129000", "1") })).toBe(400);
    expect(await statusOf(order.token)).toBe("pending");
    expect(await db.$count(stripeEvents)).toBe(0);
  });

  it("valor, moeda ou modo diferentes não confirmam o pedido", async () => {
    const { order, session } = await checkout(await cartWith(cogumelo));
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    for (const change of [{ amount_total: 1 }, { currency: "usd" }, { livemode: true }]) {
      const event = signedEvent("checkout.session.completed", { ...paid(session), ...change });
      expect(await deliver(event)).toBe(200);
    }
    expect(log).toHaveBeenCalledTimes(3);
    log.mockRestore();
    expect(await statusOf(order.token)).toBe("pending");
  });

  it("ignora sessão de outro pedido, de outro projeto e tipo desconhecido", async () => {
    const { order, session } = await checkout(await cartWith(cogumelo));
    const other = { ...paid(session), id: "cs_test_outra" };
    const foreign = { ...paid(session), client_reference_id: "pedido-de-outro-projeto" };
    expect(await deliver(signedEvent("checkout.session.completed", other))).toBe(200);
    expect(await deliver(signedEvent("checkout.session.completed", foreign))).toBe(200);
    expect(await deliver(signedEvent("charge.succeeded", paid(session)))).toBe(200);
    expect(await statusOf(order.token)).toBe("pending");
  });

  it("sessão expirada encerra o pedido, e um pedido encerrado não vira pago", async () => {
    const { order, session } = await checkout(await cartWith(cogumelo));
    await deliver(signedEvent("checkout.session.expired", { ...session, status: "expired" }));
    expect(await statusOf(order.token)).toBe("expired");
    await deliver(signedEvent("checkout.session.completed", paid(session)));
    expect(await statusOf(order.token)).toBe("expired");
  });

  it("pedido pago não expira nem é cancelado", async () => {
    const { order, session } = await checkout(await cartWith(cogumelo));
    await deliver(signedEvent("checkout.session.completed", paid(session)));
    await deliver(signedEvent("checkout.session.expired", { ...session, status: "expired" }));
    expect(await cancelOrder(db, connect(), order.token)).toBe("paid");
    expect(await statusOf(order.token)).toBe("paid");
  });

  it("não guarda nome nem e-mail de quem pagou", async () => {
    const { session } = await checkout(await cartWith(cogumelo));
    await deliver(signedEvent("checkout.session.completed", paid(session)));
    for (const table of [orders, orderItems, stripeEvents]) {
      const { rows } = await db.execute(sql`select * from ${table}`);
      expect(rows.length).toBeGreaterThan(0);
      expect(JSON.stringify(rows)).not.toMatch(/ana/i);
    }
  });
});

import { eq } from "drizzle-orm";
import { describe, expect, it, vi } from "vitest";
import { addItem, loadCart } from "@/server/cart/cart";
import { orders, shapes } from "@/server/db/schema";
import { createOrder, findOrder, PendingOrderError } from "@/server/order/orders";
import { cancelOrder, checkOrder, startCheckout } from "@/server/payments/checkout";
import { testDatabase } from "./database";
import { cogumelo, ORIGIN, testPayments } from "./payments";

const db = testDatabase();
const { connect, cartWith, review, checkout } = testPayments(db);
const statusOf = async (token: string) => (await findOrder(db, token))?.status;

describe("criação do pedido", () => {
  it("um de cada: R$ 4.460,00, no pedido e na Stripe", async () => {
    const cartId = await cartWith(
      cogumelo,
      { ...cogumelo, shape: "sino" },
      { ...cogumelo, shape: "lua" },
    );
    const { order, session } = await checkout(cartId);
    expect(order).toMatchObject({ status: "pending", totalCents: 446_000 });
    expect(session.amount_total).toBe(446_000);
    expect(session.success_url).toBe(`${ORIGIN}/pedido/${order.token}`);
  });

  it("dois Cogumelos: R$ 2.580,00", async () => {
    const { session } = await checkout(await cartWith(cogumelo, cogumelo));
    expect(session.amount_total).toBe(258_000);
  });

  it("mudar o catálogo não muda pedidos antigos", async () => {
    const { order } = await checkout(await cartWith(cogumelo));
    await db
      .update(shapes)
      .set({ priceCents: 999_900, name: "Outro nome" })
      .where(eq(shapes.id, "cogumelo"));
    expect(await findOrder(db, order.token)).toMatchObject({
      totalCents: 129_000,
      items: [{ shapeName: "Cogumelo", unitPriceCents: 129_000 }],
    });
  });

  it("cobra o preço do momento, e deixa de fora a peça que saiu do catálogo", async () => {
    const cartId = await cartWith(cogumelo, { ...cogumelo, shape: "sino" });
    await db.update(shapes).set({ priceCents: 135_000 }).where(eq(shapes.id, "cogumelo"));
    await db.update(shapes).set({ active: false }).where(eq(shapes.id, "sino"));
    const { session } = await checkout(cartId);
    expect(session.amount_total).toBe(135_000);
  });

  it("sacola vazia não vira pedido", async () => {
    const cartId = await cartWith(cogumelo);
    await db.update(shapes).set({ active: false });
    expect(await startCheckout(db, connect(), cartId, await review(cartId), ORIGIN)).toEqual({
      error: "empty",
    });
    expect(await db.$count(orders)).toBe(0);
  });

  it("não abre a cobrança se o preço ou a sacola mudou depois da confirmação", async () => {
    const cartId = await cartWith(cogumelo);
    const beforePrice = await review(cartId);
    await db.update(shapes).set({ priceCents: 135_000 }).where(eq(shapes.id, "cogumelo"));
    const pay = (reviewed: string) => startCheckout(db, connect(), cartId, reviewed, ORIGIN);
    expect(await pay(beforePrice)).toEqual({ error: "changed" });

    const beforeItem = await review(cartId);
    await addItem(db, cartId, cogumelo);
    expect(await pay(beforeItem)).toEqual({ error: "changed" });
    expect(await db.$count(orders)).toBe(0);
    expect(await pay(await review(cartId))).toHaveProperty("url");
  });

  it("dois cliques ao mesmo tempo deixam um só pedido pendente", async () => {
    const cartId = await cartWith(cogumelo);
    const reviewed = await review(cartId);
    const created = await Promise.allSettled([
      createOrder(db, cartId, reviewed),
      createOrder(db, cartId, reviewed),
    ]);
    expect(created.map(({ status }) => status).sort()).toEqual(["fulfilled", "rejected"]);
    expect(created.find(({ status }) => status === "rejected")).toMatchObject({
      reason: expect.any(PendingOrderError),
    });
    expect(await db.$count(orders)).toBe(1);
  });

  it("uma cobrança aberta antes de o simulador reiniciar não prende a sacola", async () => {
    const cartId = await cartWith(cogumelo);
    const { order } = await checkout(cartId);
    await db.update(orders).set({ stripeSessionId: "cs_test_de-outra-execucao" });
    expect(await startCheckout(db, connect(), cartId, await review(cartId), ORIGIN)).toHaveProperty(
      "url",
    );
    expect(await statusOf(order.token)).toBe("expired");
  });

  it("tentar de novo encerra a cobrança anterior antes de abrir outra", async () => {
    const cartId = await cartWith(cogumelo);
    const first = await checkout(cartId);
    const second = await checkout(cartId);
    expect(second.order.id).not.toBe(first.order.id);
    expect(await statusOf(first.order.token)).toBe("canceled");
    const old = await connect().checkout.sessions.retrieve(first.session.id);
    expect(old.status).toBe("expired");
  });

  it("se a Stripe falha, o pedido é cancelado e a sacola continua", async () => {
    const cartId = await cartWith(cogumelo);
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const refused = connect("sk_test_errada");
    expect(await startCheckout(db, refused, cartId, await review(cartId), ORIGIN)).toEqual({
      error: "payment",
    });
    expect(log).toHaveBeenCalledOnce();
    log.mockRestore();
    expect(await db.select({ status: orders.status }).from(orders)).toEqual([
      { status: "canceled" },
    ]);
    expect(await loadCart(db, cartId)).toHaveLength(1);
  });
});

describe("consulta e cancelamento", () => {
  /** Conclui a sessão no simulador, como faria a página de pagamento. */
  const finish = (url: string, end: string) =>
    fetch(url, { method: "POST", body: new URLSearchParams({ fim: end }), redirect: "manual" });

  it("com o webhook atrasado, a consulta à Stripe confirma o pedido", async () => {
    const { order, url } = await checkout(await cartWith(cogumelo));
    expect(await checkOrder(db, connect(), order.token)).toEqual({ status: "open", url });
    await finish(url, "sem-aviso");
    expect(await statusOf(order.token)).toBe("pending");
    expect(await checkOrder(db, connect(), order.token)).toEqual({ status: "paid" });
    expect(await statusOf(order.token)).toBe("paid");
  });

  it("enquanto a Stripe processa, o pedido continua pendente", async () => {
    const { order, url } = await checkout(await cartWith(cogumelo));
    await finish(url, "processando");
    expect(await checkOrder(db, connect(), order.token)).toEqual({ status: "confirming" });
    expect(await statusOf(order.token)).toBe("pending");
  });

  it("cancelar encerra a sessão na Stripe e mantém a sacola", async () => {
    const cartId = await cartWith(cogumelo);
    const { order, session } = await checkout(cartId);
    expect(await cancelOrder(db, connect(), order.token)).toBe("canceled");
    expect((await connect().checkout.sessions.retrieve(session.id)).status).toBe("expired");
    expect(await loadCart(db, cartId)).toHaveLength(1);
  });

  it("cancelar um pedido que acabou de ser pago mostra que ele foi pago", async () => {
    const cartId = await cartWith(cogumelo);
    const { order, url } = await checkout(cartId);
    await finish(url, "sem-aviso");
    expect(await cancelOrder(db, connect(), order.token)).toBe("paid");
    expect(await loadCart(db, cartId)).toEqual([]);
  });

  it("pagar de novo um pedido já pago leva ao pedido, sem cobrar outra vez", async () => {
    const cartId = await cartWith(cogumelo);
    const { order, url } = await checkout(cartId);
    await finish(url, "sem-aviso");
    expect(await startCheckout(db, connect(), cartId, await review(cartId), ORIGIN)).toEqual({
      url: `${ORIGIN}/pedido/${order.token}`,
    });
    expect(await db.$count(orders)).toBe(1);
  });

  it("pedido desconhecido não existe para ninguém", async () => {
    expect(await checkOrder(db, connect(), "x".repeat(32))).toBeNull();
    expect(await cancelOrder(db, connect(), "x".repeat(32))).toBeNull();
  });
});

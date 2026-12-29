import { randomBytes } from "node:crypto";
import { and, asc, eq, gt, lte, sql } from "drizzle-orm";
import { reviewKey, summarize } from "@/domain/cart/cart";
import { canTransition, type OrderStatus } from "@/domain/order/order";
import { type Executor, loadCart } from "@/server/cart/cart";
import type { Database } from "@/server/db/client";
import { cartItems, carts, orderItems, orders } from "@/server/db/schema";

export type OrderItem = Pick<
  typeof orderItems.$inferSelect,
  "shapeId" | "shapeName" | "glazeId" | "glazeName" | "kelvin" | "unitPriceCents" | "quantity"
>;

export type Order = typeof orders.$inferSelect & { items: OrderItem[] };

/** Já existe um pedido em andamento para esta sacola, talvez em outra aba. */
export class PendingOrderError extends Error {}

/** A sacola ou um preço mudou depois que a pessoa conferiu o pedido. */
export class CartChangedError extends Error {}

function loadItems(db: Executor, orderId: string): Promise<OrderItem[]> {
  return db
    .select({
      shapeId: orderItems.shapeId,
      shapeName: orderItems.shapeName,
      glazeId: orderItems.glazeId,
      glazeName: orderItems.glazeName,
      kelvin: orderItems.kelvin,
      unitPriceCents: orderItems.unitPriceCents,
      quantity: orderItems.quantity,
    })
    .from(orderItems)
    .where(eq(orderItems.orderId, orderId))
    .orderBy(asc(orderItems.position));
}

export async function findOrder(db: Executor, token: string): Promise<Order | null> {
  const [order] = await db.select().from(orders).where(eq(orders.token, token));
  return order ? { ...order, items: await loadItems(db, order.id) } : null;
}

export function pendingOrders(db: Executor, cartId: string) {
  return db
    .select({ token: orders.token })
    .from(orders)
    .where(and(eq(orders.cartId, cartId), eq(orders.status, "pending")));
}

/**
 * Copia nomes e preços do banco para o pedido. Devolve nulo se não há o que comprar.
 * O que a pessoa conferiu só serve para comparar: o valor cobrado vem sempre do banco.
 */
export async function createOrder(
  db: Database,
  cartId: string,
  reviewed: string,
): Promise<Order | null> {
  return db.transaction(async (tx) => {
    // Segura a sacola: uma mudança em outra aba espera o pedido ficar pronto.
    await tx.select({ id: carts.id }).from(carts).where(eq(carts.id, cartId)).for("update");
    const lines = (await loadCart(tx, cartId)).filter(({ available }) => available);
    if (lines.length === 0) return null;
    if (reviewKey(lines) !== reviewed) throw new CartChangedError();

    const [order] = await tx
      .insert(orders)
      .values({
        cartId,
        token: randomBytes(24).toString("base64url"),
        totalCents: summarize(lines).totalCents,
      })
      .onConflictDoNothing()
      .returning();
    if (!order) throw new PendingOrderError();

    await tx.insert(orderItems).values(
      lines.map((line, position) => ({
        orderId: order.id,
        position,
        shapeId: line.shapeId,
        shapeName: line.shapeName,
        glazeId: line.glazeId,
        glazeName: line.glazeName,
        kelvin: line.kelvin,
        unitPriceCents: line.unitPriceCents,
        quantity: line.quantity,
      })),
    );
    return { ...order, items: await loadItems(tx, order.id) };
  });
}

/** Falso quando o pedido deixou de ser pendente enquanto a sessão era aberta. */
export async function attachSession(db: Executor, orderId: string, sessionId: string) {
  const attached = await db
    .update(orders)
    .set({ stripeSessionId: sessionId, updatedAt: sql`now()` })
    .where(and(eq(orders.id, orderId), eq(orders.status, "pending")))
    .returning({ id: orders.id });
  return attached.length > 0;
}

/** Trava o pedido até o fim da transação: quem chega depois espera e lê o resultado. */
export async function lockOrder(tx: Executor, by: { id: string } | { token: string }) {
  const [order] = await tx
    .select()
    .from(orders)
    .where("id" in by ? eq(orders.id, by.id) : eq(orders.token, by.token))
    .for("update");
  return order ?? null;
}

/** Muda a situação de um pedido já travado. Devolve a que ficou valendo. */
export async function settle(
  tx: Executor,
  order: typeof orders.$inferSelect,
  status: OrderStatus,
): Promise<OrderStatus> {
  if (!canTransition(order.status, status)) return order.status;
  await tx
    .update(orders)
    .set({ status, updatedAt: sql`now()` })
    .where(eq(orders.id, order.id));
  if (status === "paid" && order.cartId) await takeFromCart(tx, order.id, order.cartId);
  return status;
}

/** Tira da sacola só o que foi pago. O que entrou nela durante o pagamento continua lá. */
async function takeFromCart(tx: Executor, orderId: string, cartId: string) {
  for (const { shapeId, glazeId, kelvin, quantity } of await loadItems(tx, orderId)) {
    const line = and(
      eq(cartItems.cartId, cartId),
      eq(cartItems.shapeId, shapeId),
      eq(cartItems.glazeId, glazeId),
      eq(cartItems.kelvin, kelvin),
    );
    await tx.delete(cartItems).where(and(line, lte(cartItems.quantity, quantity)));
    await tx
      .update(cartItems)
      .set({ quantity: sql`${cartItems.quantity} - ${quantity}` })
      .where(and(line, gt(cartItems.quantity, quantity)));
  }
}

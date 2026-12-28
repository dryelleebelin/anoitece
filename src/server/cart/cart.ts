import { and, asc, count, eq, gt, lt, sql } from "drizzle-orm";
import { CART_DAYS, type CartLine, MAX_LINES, MAX_QUANTITY } from "@/domain/cart/cart";
import type { NewItem } from "@/domain/cart/input";
import type { Database } from "@/server/db/client";
import { cartItems, carts, glazes, shapes } from "@/server/db/schema";

/** O banco, ou uma transação aberta nele. */
export type Executor = Database | Parameters<Parameters<Database["transaction"]>[0]>[0];

export type CartError = "unavailable" | "limit" | "full" | "missing";
export type CartResult = { cartId: string | null; error?: CartError };

const expiry = () => new Date(Date.now() + CART_DAYS * 24 * 60 * 60 * 1000);

/** Linhas com o preço de agora, lido do catálogo. Sacola vencida é como se não existisse. */
export async function loadCart(db: Executor, cartId: string): Promise<CartLine[]> {
  return db
    .select({
      id: cartItems.id,
      shapeId: shapes.id,
      shapeName: shapes.name,
      glazeId: glazes.id,
      glazeName: glazes.name,
      kelvin: cartItems.kelvin,
      quantity: cartItems.quantity,
      unitPriceCents: shapes.priceCents,
      seenPriceCents: cartItems.seenPriceCents,
      available: shapes.active,
    })
    .from(cartItems)
    .innerJoin(carts, eq(cartItems.cartId, carts.id))
    .innerJoin(shapes, eq(cartItems.shapeId, shapes.id))
    .innerJoin(glazes, eq(cartItems.glazeId, glazes.id))
    .where(and(eq(carts.id, cartId), gt(carts.expiresAt, sql`now()`)))
    .orderBy(asc(cartItems.createdAt), asc(cartItems.id));
}

/** Usa a sacola do cookie, renovando a validade, ou cria outra. */
async function openCart(db: Executor, cartId: string | null): Promise<string> {
  if (cartId) {
    const [current] = await db
      .update(carts)
      .set({ expiresAt: expiry() })
      .where(and(eq(carts.id, cartId), gt(carts.expiresAt, sql`now()`)))
      .returning({ id: carts.id });
    if (current) return current.id;
  }
  await db.delete(carts).where(lt(carts.expiresAt, sql`now()`));
  const [created] = await db.insert(carts).values({ expiresAt: expiry() }).returning();
  if (!created) throw new Error("A sacola não foi criada");
  return created.id;
}

export async function addItem(
  db: Database,
  cartId: string | null,
  item: NewItem,
): Promise<CartResult> {
  return db.transaction(async (tx) => {
    const [shape] = await tx
      .select({ id: shapes.id, priceCents: shapes.priceCents })
      .from(shapes)
      .where(and(sql`${shapes.id} = ${item.shape}`, eq(shapes.active, true)));
    const [glaze] = await tx
      .select({ id: glazes.id })
      .from(glazes)
      .where(sql`${glazes.id} = ${item.glaze}`);
    if (!shape || !glaze) return { cartId, error: "unavailable" };

    // Atualizar a validade também segura a linha da sacola: dois cliques entram em fila.
    const openId = await openCart(tx, cartId);
    const added = await tx
      .insert(cartItems)
      .values({
        cartId: openId,
        shapeId: shape.id,
        glazeId: glaze.id,
        kelvin: item.kelvin,
        quantity: 1,
        seenPriceCents: shape.priceCents,
      })
      .onConflictDoUpdate({
        target: [cartItems.cartId, cartItems.shapeId, cartItems.glazeId, cartItems.kelvin],
        set: {
          quantity: sql`${cartItems.quantity} + 1`,
          seenPriceCents: shape.priceCents,
        },
        setWhere: lt(cartItems.quantity, MAX_QUANTITY),
      })
      .returning({ id: cartItems.id });
    if (added.length === 0) return { cartId: openId, error: "limit" };

    const [lines] = await tx
      .select({ total: count() })
      .from(cartItems)
      .where(eq(cartItems.cartId, openId));
    if (lines && lines.total > MAX_LINES) {
      for (const { id } of added) await tx.delete(cartItems).where(eq(cartItems.id, id));
      return { cartId: openId, error: "full" };
    }
    return { cartId: openId };
  });
}

/** O identificador da sacola entra na condição: ninguém mexe em sacola alheia. */
const ownItem = (cartId: string, itemId: string) =>
  and(eq(cartItems.id, itemId), eq(cartItems.cartId, cartId));

export async function setQuantity(
  db: Database,
  cartId: string,
  itemId: string,
  quantity: number,
): Promise<CartResult> {
  const changed = await db
    .update(cartItems)
    .set({ quantity })
    .where(ownItem(cartId, itemId))
    .returning({ id: cartItems.id });
  return changed.length > 0 ? { cartId } : { cartId, error: "missing" };
}

/** Remover o que já não está lá dá no mesmo resultado, então não é erro. */
export async function removeItem(
  db: Database,
  cartId: string,
  itemId: string,
): Promise<CartResult> {
  await db.delete(cartItems).where(ownItem(cartId, itemId));
  return { cartId };
}

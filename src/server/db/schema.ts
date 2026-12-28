import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import type { GlazeId } from "@/domain/catalog/types";
import type { ShapeId } from "@/scene/shapes";

const createdAt = () => timestamp({ withTimezone: true }).notNull().defaultNow();

/** Peças saem do catálogo com `active`, nunca por exclusão: há pedidos que apontam para elas. */
export const shapes = pgTable(
  "shapes",
  {
    id: text().$type<ShapeId>().primaryKey(),
    name: text().notNull(),
    description: text().notNull(),
    priceCents: integer().notNull(),
    heightCm: integer().notNull(),
    widthCm: integer().notNull(),
    weightGrams: integer().notNull(),
    active: boolean().notNull().default(true),
    position: integer().notNull(),
  },
  (table) => [check("shapes_price_positive", sql`${table.priceCents} > 0`)],
);

export const glazes = pgTable("glazes", {
  id: text().$type<GlazeId>().primaryKey(),
  name: text().notNull(),
  body: text().notNull(),
  wall: text().notNull(),
  ink: text().notNull(),
  position: integer().notNull(),
});

export const carts = pgTable(
  "carts",
  {
    /** Valor do cookie: aleatório, e a única ligação com quem visita. */
    id: uuid().primaryKey().defaultRandom(),
    createdAt: createdAt(),
    expiresAt: timestamp({ withTimezone: true }).notNull(),
  },
  (table) => [index("carts_expires_at_index").on(table.expiresAt)],
);

export const cartItems = pgTable(
  "cart_items",
  {
    id: uuid().primaryKey().defaultRandom(),
    cartId: uuid()
      .notNull()
      .references(() => carts.id, { onDelete: "cascade" }),
    shapeId: text()
      .$type<ShapeId>()
      .notNull()
      .references(() => shapes.id),
    glazeId: text()
      .$type<GlazeId>()
      .notNull()
      .references(() => glazes.id),
    kelvin: integer().notNull(),
    quantity: integer().notNull(),
    /** Preço que a pessoa viu, só para avisar se mudou. O total usa sempre o do catálogo. */
    seenPriceCents: integer().notNull(),
    createdAt: createdAt(),
  },
  (table) => [
    unique("cart_items_combination").on(table.cartId, table.shapeId, table.glazeId, table.kelvin),
    check("cart_items_quantity", sql`${table.quantity} between 1 and 5`),
    check("cart_items_kelvin", sql`${table.kelvin} between 2200 and 4000`),
  ],
);

export const orderStatus = pgEnum("order_status", ["pending", "paid", "expired", "canceled"]);

export const orders = pgTable(
  "orders",
  {
    id: uuid().primaryKey().defaultRandom(),
    /** Vai no endereço do pedido. Não dá para adivinhar nem revela quantos existem. */
    token: text().notNull().unique(),
    status: orderStatus().notNull().default("pending"),
    totalCents: integer().notNull(),
    /** Sacola de origem, esvaziada quando o pagamento é confirmado. */
    cartId: uuid().references(() => carts.id, { onDelete: "set null" }),
    stripeSessionId: text().unique(),
    createdAt: createdAt(),
    updatedAt: createdAt(),
  },
  (table) => [
    check("orders_total_positive", sql`${table.totalCents} > 0`),
    // Um pagamento por vez: dois cliques, ou duas abas, não abrem duas cobranças.
    uniqueIndex("orders_one_pending_per_cart")
      .on(table.cartId)
      .where(sql`${table.status} = 'pending'`),
  ],
);

/** Cópia do que foi comprado: mudar o catálogo não muda um pedido antigo. */
export const orderItems = pgTable(
  "order_items",
  {
    id: uuid().primaryKey().defaultRandom(),
    orderId: uuid()
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    position: integer().notNull(),
    shapeId: text().$type<ShapeId>().notNull(),
    shapeName: text().notNull(),
    glazeId: text().$type<GlazeId>().notNull(),
    glazeName: text().notNull(),
    kelvin: integer().notNull(),
    unitPriceCents: integer().notNull(),
    quantity: integer().notNull(),
  },
  (table) => [
    unique("order_items_position").on(table.orderId, table.position),
    check("order_items_quantity", sql`${table.quantity} between 1 and 5`),
    check("order_items_price_positive", sql`${table.unitPriceCents} > 0`),
  ],
);

/** O identificador do evento é a chave: a Stripe pode mandar o mesmo mais de uma vez. */
export const stripeEvents = pgTable("stripe_events", {
  id: text().primaryKey(),
  type: text().notNull(),
  receivedAt: createdAt(),
});

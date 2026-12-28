import { sql } from "drizzle-orm";
import { afterAll, beforeEach, inject } from "vitest";
import { createDatabase } from "@/server/db/client";
import { seedDatabase } from "@/server/db/setup";

/** Banco de teste com o catálogo inicial e sem sacolas, pedidos nem eventos. */
export function testDatabase() {
  const { db, close } = createDatabase(inject("databaseUrl"), { max: 10 });
  beforeEach(async () => {
    await db.execute(sql`truncate carts, cart_items, orders, order_items, stripe_events`);
    await seedDatabase(db);
  });
  afterAll(close);
  return db;
}

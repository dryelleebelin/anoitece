import { sql } from "drizzle-orm";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { seedCatalog } from "@/server/catalog/seed";
import type { Database } from "./client";
import { glazes, shapes } from "./schema";

export const MIGRATIONS = "src/server/db/migrations";

export const runMigrations = (db: Database) => migrate(db, { migrationsFolder: MIGRATIONS });

/** Pode rodar de novo: volta o catálogo ao inicial, sem mexer em sacolas e pedidos. */
export async function seedDatabase(db: Database) {
  await db.transaction(async (tx) => {
    await tx
      .insert(shapes)
      .values(seedCatalog.shapes.map((shape, position) => ({ ...shape, position })))
      .onConflictDoUpdate({
        target: shapes.id,
        set: {
          name: sql`excluded.name`,
          description: sql`excluded.description`,
          priceCents: sql`excluded.price_cents`,
          heightCm: sql`excluded.height_cm`,
          widthCm: sql`excluded.width_cm`,
          weightGrams: sql`excluded.weight_grams`,
          active: true,
          position: sql`excluded.position`,
        },
      });
    await tx
      .insert(glazes)
      .values(seedCatalog.glazes.map((glaze, position) => ({ ...glaze, position })))
      .onConflictDoUpdate({
        target: glazes.id,
        set: {
          name: sql`excluded.name`,
          body: sql`excluded.body`,
          wall: sql`excluded.wall`,
          ink: sql`excluded.ink`,
          position: sql`excluded.position`,
        },
      });
  });
}

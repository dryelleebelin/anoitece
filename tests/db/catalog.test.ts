import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { loadCatalog } from "@/server/catalog/catalog";
import { seedCatalog } from "@/server/catalog/seed";
import { shapes } from "@/server/db/schema";
import { seedDatabase } from "@/server/db/setup";
import { testDatabase } from "./database";

const db = testDatabase();

describe("catálogo no banco", () => {
  it("traz as peças e os esmaltes iniciais, em ordem", async () => {
    expect(await loadCatalog(db)).toEqual(seedCatalog);
  });

  it("esconde a peça que saiu do catálogo", async () => {
    await db.update(shapes).set({ active: false }).where(eq(shapes.id, "sino"));
    const catalog = await loadCatalog(db);
    expect(catalog.shapes.map(({ id }) => id)).toEqual(["cogumelo", "lua"]);
  });

  it("gravar o catálogo de novo não duplica nada", async () => {
    await seedDatabase(db);
    expect(await loadCatalog(db)).toEqual(seedCatalog);
  });

  it("recusa preço zero", async () => {
    await expect(
      db.update(shapes).set({ priceCents: 0 }).where(eq(shapes.id, "lua")),
    ).rejects.toMatchObject({ cause: { constraint: "shapes_price_positive" } });
  });
});

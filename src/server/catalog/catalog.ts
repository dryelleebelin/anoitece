import { asc, eq } from "drizzle-orm";
import { unstable_cache } from "next/cache";
import type { Catalog } from "@/domain/catalog/types";
import { parseCombination } from "@/domain/combination/combination";
import { type Database, getDatabase } from "@/server/db/client";
import { glazes, shapes } from "@/server/db/schema";

export async function loadCatalog(db: Database): Promise<Catalog> {
  const [activeShapes, allGlazes] = await Promise.all([
    db
      .select({
        id: shapes.id,
        name: shapes.name,
        description: shapes.description,
        priceCents: shapes.priceCents,
        heightCm: shapes.heightCm,
        widthCm: shapes.widthCm,
        weightGrams: shapes.weightGrams,
      })
      .from(shapes)
      .where(eq(shapes.active, true))
      .orderBy(asc(shapes.position)),
    db
      .select({
        id: glazes.id,
        name: glazes.name,
        body: glazes.body,
        wall: glazes.wall,
        ink: glazes.ink,
      })
      .from(glazes)
      .orderBy(asc(glazes.position)),
  ]);
  return { shapes: activeShapes, glazes: allGlazes };
}

/**
 * O catálogo muda pouco e aparece em toda página. Sacola e pedido não passam por
 * aqui: leem o preço direto do banco.
 *
 * `use cache` exigiria Cache Components, que tira do HTML inicial tudo o que depende
 * do endereço. Aqui, a combinação escolhida precisa vir na primeira pintura.
 */
export const getCatalog = unstable_cache(() => loadCatalog(getDatabase()), ["catalogo"], {
  revalidate: 300,
  tags: ["catalogo"],
});

/** A forma e o esmalte pedidos no endereço, com nome e cores. */
export function findCombination(catalog: Catalog, query: Parameters<typeof parseCombination>[0]) {
  const combination = parseCombination(query, catalog);
  const shape = catalog.shapes.find(({ id }) => id === combination.shape);
  const glaze = catalog.glazes.find(({ id }) => id === combination.glaze);
  if (!shape || !glaze) throw new Error("Combinação fora do catálogo");
  return { shape, glaze };
}

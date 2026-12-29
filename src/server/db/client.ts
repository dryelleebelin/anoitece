import { attachDatabasePool } from "@vercel/functions";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

export type Database = NodePgDatabase<typeof schema>;

export function createDatabase(url: string, options: { max?: number } = {}) {
  const pool = new Pool({ connectionString: url, max: options.max ?? 5 });
  // Na Vercel, fecha as conexões ociosas antes de a função ser suspensa. Fora dela, não faz nada.
  attachDatabasePool(pool);
  // Sem isto, uma conexão ociosa que cai derruba o processo inteiro.
  pool.on("error", (error) => console.error("Conexão ociosa com o banco caiu:", error.message));
  return { db: drizzle(pool, { schema, casing: "snake_case" }), close: () => pool.end() };
}

// Em desenvolvimento, cada recarga do módulo abriria um novo conjunto de conexões.
const shared = globalThis as typeof globalThis & { anoiteceDatabase?: Database };

/** Conecta no primeiro uso, para o build não precisar do banco. */
export function getDatabase(): Database {
  if (shared.anoiteceDatabase) return shared.anoiteceDatabase;
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("Falta DATABASE_URL. Veja .env.example.");
  shared.anoiteceDatabase = createDatabase(url).db;
  return shared.anoiteceDatabase;
}

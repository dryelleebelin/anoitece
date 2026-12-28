// Aplica as migrações e grava o catálogo inicial. Uso: npm run db:setup
import { createDatabase } from "../src/server/db/client";
import { runMigrations, seedDatabase } from "../src/server/db/setup";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("Falta DATABASE_URL. Veja .env.example.");

const { db, close } = createDatabase(url, { max: 1 });
try {
  await runMigrations(db);
  await seedDatabase(db);
  console.log("Banco pronto: migrações aplicadas e catálogo gravado.");
} finally {
  await close();
}

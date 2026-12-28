import { Client } from "pg";
import type { TestProject } from "vitest/node";
import { createDatabase } from "@/server/db/client";
import { runMigrations } from "@/server/db/setup";

declare module "vitest" {
  interface ProvidedContext {
    databaseUrl: string;
  }
}

/** Recria o banco de teste do zero, para provar também que as migrações rodam. */
export default async function setup(project: TestProject) {
  const databaseUrl = process.env.TEST_DATABASE_URL;
  if (!databaseUrl) throw new Error("Falta TEST_DATABASE_URL. Veja .env.example.");
  const url = new URL(databaseUrl);
  const name = url.pathname.slice(1);
  // Este banco é apagado: a trava evita apontar para outro por engano.
  if (!/^[a-z_]+_test$/.test(name)) throw new Error("O banco de teste precisa terminar em _test.");

  url.pathname = "/postgres";
  const admin = new Client({ connectionString: url.href });
  await admin.connect();
  await admin.query(`drop database if exists ${name} with (force)`);
  await admin.query(`create database ${name}`);
  await admin.end();

  const { db, close } = createDatabase(databaseUrl, { max: 1 });
  await runMigrations(db);
  await close();
  project.provide("databaseUrl", databaseUrl);
}

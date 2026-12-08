import "server-only";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import type { ExtractTablesWithRelations, SQL } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT, PgTransaction } from "drizzle-orm/pg-core";
import { getEnv } from "@/env";
import * as schema from "./schema";

export { schema };
export type Schema = typeof schema;
export type Db = PgDatabase<PgQueryResultHKT, Schema>;
export type Tx = PgTransaction<PgQueryResultHKT, Schema, ExtractTablesWithRelations<Schema>>;
/** Services accept either, so a caller can compose several services in one transaction. */
export type DbOrTx = Db | Tx;

export const MIGRATIONS_FOLDER = path.join(process.cwd(), "src/server/db/migrations");

let dbPromise: Promise<Db> | undefined;

/**
 * The process-wide database. Postgres in preview/production; PGlite (in-process,
 * file-backed) for local development and e2e, migrated on first use. Production
 * never migrates at request time: that is a release step (`npm run db:migrate`).
 */
export function getDb(): Promise<Db> {
  dbPromise ??= openDb();
  return dbPromise;
}

/** Test-only: point the process-wide database at a test instance. */
export function setDbForTests(db: Db | undefined): void {
  dbPromise = db ? Promise.resolve(db) : undefined;
}

async function openDb(): Promise<Db> {
  const env = getEnv();
  if (env.DB_DRIVER === "postgres") {
    const { Pool } = await import("pg");
    const { drizzle } = await import("drizzle-orm/node-postgres");
    const pool = new Pool({ connectionString: env.DATABASE_URL, max: 5 });
    return drizzle({ client: pool, schema });
  }
  return openPglite(env.PGLITE_DATA_DIR ?? path.join(process.cwd(), ".data/pglite"));
}

/** A PGlite database with the extensions our migrations need, fully migrated. */
export async function openPglite(dataDir?: string): Promise<Db> {
  const { PGlite } = await import("@electric-sql/pglite");
  const { btree_gist } = await import("@electric-sql/pglite/contrib/btree_gist");
  const { drizzle } = await import("drizzle-orm/pglite");
  const { migrate } = await import("drizzle-orm/pglite/migrator");
  // PGlite creates its data directory but not missing parents (e.g. ".data/" on a fresh checkout).
  if (dataDir) await mkdir(path.dirname(path.resolve(dataDir)), { recursive: true });
  const client = await PGlite.create({
    ...(dataDir ? { dataDir } : {}),
    extensions: { btree_gist },
  });
  const db = drizzle({ client, schema });
  await migrate(db, { migrationsFolder: MIGRATIONS_FOLDER });
  return db;
}

/**
 * Rows of a raw SQL query. Both drivers (PGlite, node-postgres) return `{ rows }`,
 * but the shared PgDatabase type can't express that, hence the one cast here.
 */
export async function queryRows<T>(db: DbOrTx, query: SQL): Promise<T[]> {
  const result = (await db.execute(query)) as { rows: T[] };
  return result.rows;
}

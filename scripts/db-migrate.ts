/**
 * Release step: apply pending migrations (06-PRODUCTION-READINESS.md §4).
 * Postgres uses the unpooled connection (migrations need a session, not PgBouncer).
 * Run with `npm run db:migrate`.
 */
import path from "node:path";
import { getEnv } from "@/env";
import { MIGRATIONS_FOLDER, openPglite } from "@/server/db";

async function main(): Promise<void> {
  const env = getEnv();
  if (env.DB_DRIVER === "pglite") {
    const dir = env.PGLITE_DATA_DIR ?? path.join(process.cwd(), ".data/pglite");
    await openPglite(dir); // migrates on open
    console.log(`Migrated PGlite database at ${dir}`);
    return;
  }
  const url = env.DATABASE_URL_UNPOOLED ?? env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL_UNPOOLED (or DATABASE_URL) is required.");
  const { Pool } = await import("pg");
  const { drizzle } = await import("drizzle-orm/node-postgres");
  const { migrate } = await import("drizzle-orm/node-postgres/migrator");
  const pool = new Pool({ connectionString: url, max: 1 });
  try {
    await migrate(drizzle({ client: pool }), { migrationsFolder: MIGRATIONS_FOLDER });
    console.log("Migrated Postgres database.");
  } finally {
    await pool.end();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});

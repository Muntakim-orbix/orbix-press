import { randomBytes } from "node:crypto";
import { MIGRATIONS_FOLDER, openPglite, schema, type Db } from "@/server/db";

export type TestDb = { db: Db; close: () => Promise<void> };

/**
 * A fresh, fully migrated database for one test file.
 * - TEST_DATABASE_URL set (CI Postgres job): creates a throwaway database on that server.
 * - Otherwise: an in-memory PGlite instance.
 */
export async function createTestDb(): Promise<TestDb> {
  const adminUrl = process.env.TEST_DATABASE_URL;
  if (!adminUrl) {
    const db = await openPglite();
    return {
      db,
      close: async () => {
        await (db as unknown as { $client: { close: () => Promise<void> } }).$client.close();
      },
    };
  }

  const { Pool } = await import("pg");
  const { drizzle } = await import("drizzle-orm/node-postgres");
  const { migrate } = await import("drizzle-orm/node-postgres/migrator");
  const name = `orbix_t_${randomBytes(6).toString("hex")}`;
  const admin = new Pool({ connectionString: adminUrl, max: 1 });
  await admin.query(`CREATE DATABASE ${name}`);
  const url = new URL(adminUrl);
  url.pathname = `/${name}`;
  const pool = new Pool({ connectionString: url.toString(), max: 10 });
  const db = drizzle({ client: pool, schema });
  await migrate(db, { migrationsFolder: MIGRATIONS_FOLDER });
  return {
    db: db as unknown as Db,
    close: async () => {
      await pool.end();
      await admin.query(`DROP DATABASE IF EXISTS ${name} WITH (FORCE)`);
      await admin.end();
    },
  };
}

/** True when running against real Postgres (true concurrency available). */
export const onRealPostgres = (): boolean => Boolean(process.env.TEST_DATABASE_URL);

/** The SQLSTATE of a database error, unwrapping Drizzle's query error. */
export function pgCode(error: unknown): string | undefined {
  let current: unknown = error;
  for (let depth = 0; depth < 4 && current; depth++) {
    if (typeof current !== "object") break;
    const code = (current as { code?: unknown }).code;
    if (typeof code === "string" && /^[0-9A-Z]{5}$/.test(code)) return code;
    current = (current as { cause?: unknown }).cause;
  }
  return undefined;
}

/** Run `fn` and return the SQLSTATE it failed with (fails the test if it succeeds). */
export async function expectPgError(fn: () => Promise<unknown>): Promise<string> {
  try {
    await fn();
  } catch (error) {
    const code = pgCode(error);
    if (!code) throw error;
    return code;
  }
  throw new Error("expected a database error, but the statement succeeded");
}

export const SQLSTATE = {
  checkViolation: "23514",
  exclusionViolation: "23P01",
  uniqueViolation: "23505",
  foreignKeyViolation: "23503",
  insufficientPrivilege: "42501",
} as const;

/** The single row an INSERT ... RETURNING produced; throws instead of a non-null assertion. */
export function one<T>(rows: readonly T[]): T {
  const [row] = rows;
  if (row === undefined) throw new Error("expected exactly one row, got none");
  return row;
}

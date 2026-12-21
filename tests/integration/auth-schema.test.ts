import { getSchema } from "better-auth/db";
import { getTableColumns, getTableName, is } from "drizzle-orm";
import { getTableConfig, PgTable } from "drizzle-orm/pg-core";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildAuthOptions } from "@/server/auth/auth";
import * as schema from "@/server/db/schema";
import { createTestDb, type TestDb } from "./helpers/db";

/**
 * Better Auth owns the shape of its tables; we own the Drizzle definitions and the
 * migrations. This test fails when a Better Auth upgrade (or a config change such as
 * a new plugin) needs columns our migrations don't have.
 */
let t: TestDb;
let expected: ReturnType<typeof getSchema>;

beforeAll(async () => {
  t = await createTestDb();
  expected = getSchema(
    buildAuthOptions(t.db, { baseURL: "http://localhost:3000", secret: "x".repeat(40), rateLimit: "strict" }),
  );
});
afterAll(() => t.close());

function drizzleTable(model: string): PgTable {
  const table: unknown = (schema as Record<string, unknown>)[model];
  if (!is(table, PgTable)) throw new Error(`No Drizzle table exported as "${model}" (Better Auth model name).`);
  return table;
}

describe("Better Auth schema matches the Drizzle tables", () => {
  it("covers every model Better Auth needs, including database rate limiting", () => {
    expect(Object.keys(expected).sort()).toEqual(["account", "rateLimit", "session", "user", "verification"]);
  });

  it("has every field with the right type, nullability, uniqueness and reference", () => {
    const problems: string[] = [];
    for (const [model, { fields }] of Object.entries(expected)) {
      const table = drizzleTable(model);
      const columns = getTableColumns(table);
      const foreignKeys = getTableConfig(table).foreignKeys.map((fk) => fk.reference());

      for (const [name, field] of Object.entries(fields)) {
        const column = columns[name];
        const where = `${model}.${name}`;
        if (!column) {
          problems.push(`${where}: missing`);
          continue;
        }
        if (column.dataType !== field.type) problems.push(`${where}: ${column.dataType}, Better Auth wants ${String(field.type)}`);
        if (Boolean(field.required) !== column.notNull) problems.push(`${where}: notNull=${String(column.notNull)}`);
        if (field.unique && !column.isUnique) problems.push(`${where}: not unique`);
        if (field.references) {
          const fk = foreignKeys.find((r) => r.columns.some((c) => c.name === column.name));
          const target = fk ? getTableName(fk.foreignTable) : undefined;
          if (target !== getTableName(drizzleTable(field.references.model))) {
            problems.push(`${where}: should reference ${field.references.model}`);
          }
        }
      }
    }
    expect(problems).toEqual([]);
  });

  it("has no required columns Better Auth doesn't know about (its inserts would fail)", () => {
    const problems: string[] = [];
    for (const [model, { fields }] of Object.entries(expected)) {
      for (const [name, column] of Object.entries(getTableColumns(drizzleTable(model)))) {
        if (name === "id" || name in fields) continue;
        if (column.notNull && !column.hasDefault) problems.push(`${model}.${name}`);
      }
    }
    expect(problems).toEqual([]);
  });
});

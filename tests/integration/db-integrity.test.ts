import { sql, type SQL } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { queryRows, schema } from "@/server/db";
import { createTestDb, expectPgError, one, SQLSTATE, type TestDb } from "./helpers/db";
import { makeCustomer, makeJob, makeMachine, makeMaterial, makeUser } from "./helpers/factories";

let t: TestDb;
beforeAll(async () => {
  t = await createTestDb();
});
afterAll(async () => {
  await t.close();
});

const rows = <T>(query: SQL) => queryRows<T>(t.db, query);

describe("schema catalog", () => {
  it("creates every table from the plan plus the Better Auth tables", async () => {
    const tables = await rows<{ name: string }>(
      sql`select table_name as name from information_schema.tables where table_schema = 'public' and table_type = 'BASE TABLE'`,
    );
    expect(tables.map((r) => r.name).sort()).toHaveLength(40);
  });

  it("indexes every single-column foreign key (01-DOMAIN.md conventions)", async () => {
    const unindexed = await rows<{ tbl: string; col: string }>(sql`
      select c.conrelid::regclass::text as tbl, a.attname as col
      from pg_constraint c
      join pg_attribute a on a.attrelid = c.conrelid and a.attnum = c.conkey[1]
      where c.contype = 'f'
        and c.connamespace = 'public'::regnamespace
        and array_length(c.conkey, 1) = 1
        and not exists (
          select 1 from pg_index i
          where i.indrelid = c.conrelid and i.indkey[0] = c.conkey[1]
        )
      order by 1, 2`);
    expect(unindexed.map((r) => `${r.tbl}.${r.col}`)).toEqual([]);
  });
});

describe("CHECK constraints reject impossible rows", () => {
  it("rejects negative stock on hand", async () => {
    const code = await expectPgError(() => makeMaterial(t.db, { onHand: "-1" }));
    expect(code).toBe(SQLSTATE.checkViolation);
  });

  it("rejects a zero-amount payment", async () => {
    const user = await makeUser(t.db, { roles: ["accounts"] });
    const customer = await makeCustomer(t.db);
    const invoice = one(
      await t.db
        .insert(schema.invoices)
        .values({ number: "INV-T-1", customerId: customer.id, totalSen: 1000 })
        .returning(),
    );
    const code = await expectPgError(() =>
      t.db.insert(schema.payments).values({
        invoiceId: invoice.id,
        amountSen: 0,
        method: "Bank Transfer",
        receivedAt: new Date(),
        recordedBy: user.id,
        idempotencyKey: "k-zero",
      }),
    );
    expect(code).toBe(SQLSTATE.checkViolation);
  });

  it("rejects an invoice paid beyond its total", async () => {
    const customer = await makeCustomer(t.db);
    const code = await expectPgError(() =>
      t.db
        .insert(schema.invoices)
        .values({ number: "INV-T-2", customerId: customer.id, totalSen: 1000, paidSen: 1001 }),
    );
    expect(code).toBe(SQLSTATE.checkViolation);
  });

  it("rejects a due date before the start date", async () => {
    const customer = await makeCustomer(t.db);
    const code = await expectPgError(() =>
      t.db.insert(schema.jobs).values({
        number: "J-T-DATES",
        customerId: customer.id,
        ticket: {},
        startDate: "2027-03-10",
        dueDate: "2027-03-09",
      }),
    );
    expect(code).toBe(SQLSTATE.checkViolation);
  });

  it("rejects a courier shipment without tracking", async () => {
    const job = await makeJob(t.db);
    const code = await expectPgError(() =>
      t.db.insert(schema.shipments).values({ jobId: job.id, method: "courier", packages: 1 }),
    );
    expect(code).toBe(SQLSTATE.checkViolation);
  });

  it("rejects a digital proof without a link token", async () => {
    const job = await makeJob(t.db);
    const owner = await makeUser(t.db);
    const asset = one(
      await t.db
        .insert(schema.assets)
        .values({
          ownerUserId: owner.id,
          kind: "artwork",
          blobKey: "k/1",
          mime: "application/pdf",
          bytes: 1,
          sha256: "x",
        })
        .returning(),
    );
    const artwork = one(
      await t.db
        .insert(schema.artworkFiles)
        .values({ jobId: job.id, version: 1, source: "upload", assetId: asset.id })
        .returning(),
    );
    const code = await expectPgError(() =>
      t.db.insert(schema.proofs).values({
        jobId: job.id,
        artworkFileId: artwork.id,
        number: 1,
        kind: "digital",
        assetId: asset.id,
      }),
    );
    expect(code).toBe(SQLSTATE.checkViolation);
  });
});

describe("schedule slots cannot double-book a machine", () => {
  const at = (hhmm: string) => new Date(`2027-03-10T${hhmm}:00+08:00`);

  it("rejects an overlapping slot on the same machine, allows adjacent, cancelled and other machines", async () => {
    const machine = await makeMachine(t.db);
    const other = await makeMachine(t.db, { name: "Heidelberg SM52" });
    const job = await makeJob(t.db);
    const slot = (machineId: string, from: string, to: string, status?: "cancelled") =>
      t.db.insert(schema.scheduleSlots).values({
        jobId: job.id,
        machineId,
        operation: "print",
        startsAt: at(from),
        endsAt: at(to),
        ...(status ? { status } : {}),
      });

    await slot(machine.id, "09:00", "11:00");
    expect(await expectPgError(() => slot(machine.id, "10:30", "12:00"))).toBe(
      SQLSTATE.exclusionViolation,
    );
    await expect(slot(machine.id, "11:00", "12:00")).resolves.toBeDefined(); // adjacent: [) ranges
    await expect(slot(machine.id, "09:30", "10:00", "cancelled")).resolves.toBeDefined();
    await expect(slot(other.id, "09:00", "11:00")).resolves.toBeDefined();
  });

  it("rejects a slot that ends before it starts", async () => {
    const machine = await makeMachine(t.db);
    const job = await makeJob(t.db);
    const code = await expectPgError(() =>
      t.db.insert(schema.scheduleSlots).values({
        jobId: job.id,
        machineId: machine.id,
        operation: "print",
        startsAt: at("12:00"),
        endsAt: at("11:00"),
      }),
    );
    expect(code).toBe(SQLSTATE.checkViolation);
  });
});

describe("append-only ledgers", () => {
  it("blocks UPDATE and DELETE on audit_log", async () => {
    await t.db
      .insert(schema.auditLog)
      .values({ action: "test", entity: "thing", entityId: "user-text-id" });
    expect(
      await expectPgError(() => t.db.update(schema.auditLog).set({ action: "tampered" })),
    ).toBe(SQLSTATE.insufficientPrivilege);
    expect(await expectPgError(() => t.db.delete(schema.auditLog))).toBe(
      SQLSTATE.insufficientPrivilege,
    );
  });

  it("blocks UPDATE and DELETE on stock_movements", async () => {
    const material = await makeMaterial(t.db);
    await t.db
      .insert(schema.stockMovements)
      .values({ materialId: material.id, kind: "receive", qty: "10" });
    expect(await expectPgError(() => t.db.update(schema.stockMovements).set({ qty: "999" }))).toBe(
      SQLSTATE.insufficientPrivilege,
    );
    expect(await expectPgError(() => t.db.delete(schema.stockMovements))).toBe(
      SQLSTATE.insufficientPrivilege,
    );
  });
});

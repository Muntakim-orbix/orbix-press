import { randomUUID } from "node:crypto";
import type { Db } from "@/server/db";
import { schema } from "@/server/db";
import type { Role } from "@/server/auth/permissions";

type NewUser = typeof schema.user.$inferInsert;

/** Inserts a user row directly (no Better Auth flow) plus the given roles. */
export async function makeUser(
  db: Db,
  opts: { roles?: Role[]; email?: string; name?: string; emailVerified?: boolean } = {},
) {
  const id = randomUUID();
  const row: NewUser = {
    id,
    name: opts.name ?? "Test User",
    email: opts.email ?? `user-${id.slice(0, 8)}@test.invalid`,
    emailVerified: opts.emailVerified ?? true,
  };
  const [user] = await db.insert(schema.user).values(row).returning();
  if (!user) throw new Error("makeUser: insert returned nothing");
  if (opts.roles?.length) {
    await db.insert(schema.userRoles).values(opts.roles.map((role) => ({ userId: id, role })));
  }
  return user;
}

export async function makeCustomer(db: Db, opts: { userId?: string; name?: string } = {}) {
  const [customer] = await db
    .insert(schema.customers)
    .values({
      name: opts.name ?? "Kopi Kita Roastery",
      email: `c-${randomUUID().slice(0, 8)}@test.invalid`,
    })
    .returning();
  if (!customer) throw new Error("makeCustomer: insert returned nothing");
  if (opts.userId) {
    await db.insert(schema.customerUsers).values({ customerId: customer.id, userId: opts.userId });
  }
  return customer;
}

export async function makeMachine(db: Db, opts: Partial<typeof schema.machines.$inferInsert> = {}) {
  const [machine] = await db
    .insert(schema.machines)
    .values({
      name: "HP Indigo 7K",
      type: "digital",
      maxSheetWMm: 330,
      maxSheetHMm: 482,
      maxColors: 4,
      duplex: true,
      sheetsPerHour: 2000,
      makereadyMin: 10,
      makereadySheets: 5,
      runWasteBp: 300,
      hourlyRateSen: 18000,
      ...opts,
    })
    .returning();
  if (!machine) throw new Error("makeMachine: insert returned nothing");
  return machine;
}

export async function makeJob(db: Db, opts: { customerId?: string; number?: string } = {}) {
  const customerId = opts.customerId ?? (await makeCustomer(db)).id;
  const [job] = await db
    .insert(schema.jobs)
    .values({ number: opts.number ?? `J-TEST-${randomUUID().slice(0, 6)}`, customerId, ticket: {} })
    .returning();
  if (!job) throw new Error("makeJob: insert returned nothing");
  return job;
}

export async function makeMaterial(
  db: Db,
  opts: Partial<typeof schema.materials.$inferInsert> = {},
) {
  const [material] = await db
    .insert(schema.materials)
    .values({
      sku: `SKU-${randomUUID().slice(0, 8)}`,
      name: "Art Card 310gsm SRA3",
      category: "paper",
      unit: "sheet",
      onHand: "1000",
      reorderLevel: "200",
      ...opts,
    })
    .returning();
  if (!material) throw new Error("makeMaterial: insert returned nothing");
  return material;
}

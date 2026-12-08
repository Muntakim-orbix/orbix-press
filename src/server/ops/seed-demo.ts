import "server-only";
import { inArray } from "drizzle-orm";
import type { Env } from "@/env";
import { schema, type Db } from "@/server/db";
import { audit } from "@/server/services/audit";
import {
  DEMO_EMAIL_DOMAIN,
  demoCustomers,
  demoFinishingOps,
  demoInkOptions,
  demoMachines,
  demoMaterials,
  demoPaperStocks,
  demoPriceBookData,
  demoProductRules,
  demoSettings,
  demoStaff,
} from "./demo-catalog";
import { createPasswordUser, findUserIdByEmail } from "./users";

/**
 * Refuse to seed anything that could be production (SEC-DATA: the production database
 * is never seeded). A real Postgres also needs an explicit ALLOW_DEMO_SEED=true, so a
 * developer pointing DATABASE_URL at the wrong database can't seed it by accident.
 */
export function assertDemoSeedAllowed(env: Pick<Env, "APP_ENV" | "NODE_ENV" | "ALLOW_DEMO_SEED" | "DB_DRIVER">): void {
  if (env.APP_ENV === "production") throw new Error("Refusing to seed demo data in production.");
  if ((env.NODE_ENV === "production" || env.DB_DRIVER === "postgres") && !env.ALLOW_DEMO_SEED) {
    throw new Error("Refusing to seed: set ALLOW_DEMO_SEED=true to seed this database.");
  }
}

export type SeedSummary = { users: string[]; skippedUsers: string[] };

/** Idempotent: re-running adds what is missing and leaves existing rows alone. */
export async function seedDemo(db: Db, opts: { password: string }): Promise<SeedSummary> {
  return db.transaction(async (tx) => {
    await tx.insert(schema.materials).values(demoMaterials).onConflictDoNothing();
    const skus = [...new Set([...demoPaperStocks.map((p) => p.materialSku), ...demoProductRules.map((r) => r.packagingSku)])];
    const materialRows = await tx
      .select({ id: schema.materials.id, sku: schema.materials.sku })
      .from(schema.materials)
      .where(inArray(schema.materials.sku, skus));
    const materialId = (sku: string) => {
      const row = materialRows.find((m) => m.sku === sku);
      if (!row) throw new Error(`Seed material ${sku} is missing.`);
      return row.id;
    };

    await tx
      .insert(schema.paperStocks)
      .values(demoPaperStocks.map(({ materialSku, ...p }) => ({ ...p, materialId: materialId(materialSku) })))
      .onConflictDoNothing();
    await tx.insert(schema.inkOptions).values(demoInkOptions).onConflictDoNothing();
    await tx.insert(schema.finishingOps).values(demoFinishingOps).onConflictDoNothing();
    await tx
      .insert(schema.productRules)
      .values(demoProductRules.map(({ packagingSku, ...r }) => ({ ...r, packagingMaterialId: materialId(packagingSku) })))
      .onConflictDoNothing();

    const existingMachines = await tx.select({ name: schema.machines.name }).from(schema.machines);
    const newMachines = demoMachines.filter((m) => !existingMachines.some((e) => e.name === m.name));
    if (newMachines.length > 0) await tx.insert(schema.machines).values(newMachines);

    await tx
      .insert(schema.settings)
      .values(Object.entries(demoSettings).map(([key, value]) => ({ key, value })))
      .onConflictDoNothing();

    const summary: SeedSummary = { users: [], skippedUsers: [] };
    const people = [
      ...demoStaff.map((s) => ({ email: `${s.role}@${DEMO_EMAIL_DOMAIN}`, name: s.name, roles: [s.role] as const })),
      ...demoCustomers.map((c) => ({
        email: `${c.key}@${DEMO_EMAIL_DOMAIN}`,
        name: c.name,
        roles: ["customer"] as const,
        customer: { company: c.company, phone: c.phone },
      })),
    ];
    for (const person of people) {
      if (await findUserIdByEmail(tx, person.email)) {
        summary.skippedUsers.push(person.email);
        continue;
      }
      await createPasswordUser(tx, { ...person, password: opts.password });
      summary.users.push(person.email);
    }

    const adminId = await findUserIdByEmail(tx, `admin@${DEMO_EMAIL_DOMAIN}`);
    if (!adminId) throw new Error("Demo admin is missing.");
    await tx
      .insert(schema.priceBookVersions)
      .values({ version: 1, effectiveFrom: new Date(), publishedBy: adminId, data: demoPriceBookData })
      .onConflictDoNothing();

    await audit(tx, { actorUserId: null, action: "demo.seeded", entity: "system", after: { users: summary.users.length } });
    return summary;
  });
}

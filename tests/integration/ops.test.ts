import { count, eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { getActor } from "@/server/auth/session";
import { schema } from "@/server/db";
import { createAdmin } from "@/server/ops/admin";
import { DEMO_EMAIL_DOMAIN, demoMachines, demoMaterials } from "@/server/ops/demo-catalog";
import { assertDemoSeedAllowed, seedDemo } from "@/server/ops/seed-demo";
import { findUserIdByEmail } from "@/server/ops/users";
import { authRequest, resetTestAuth, signUp, useTestAuth, withCookie } from "./helpers/auth";
import { createTestDb, one, type TestDb } from "./helpers/db";

const DEMO_PASSWORD = "demo-password-for-tests";

describe("demo seed guard", () => {
  const base = { APP_ENV: "local", NODE_ENV: "development", ALLOW_DEMO_SEED: false, DB_DRIVER: "pglite" } as const;

  it("allows local PGlite databases", () => {
    expect(() => { assertDemoSeedAllowed(base); }).not.toThrow();
  });

  it("always refuses production, even with ALLOW_DEMO_SEED", () => {
    expect(() => { assertDemoSeedAllowed({ ...base, APP_ENV: "production", ALLOW_DEMO_SEED: true }); }).toThrow(/production/);
  });

  it("requires ALLOW_DEMO_SEED for production builds and real Postgres", () => {
    expect(() => { assertDemoSeedAllowed({ ...base, NODE_ENV: "production" }); }).toThrow(/ALLOW_DEMO_SEED/);
    expect(() => { assertDemoSeedAllowed({ ...base, DB_DRIVER: "postgres" }); }).toThrow(/ALLOW_DEMO_SEED/);
    expect(() => { assertDemoSeedAllowed({ ...base, APP_ENV: "preview", DB_DRIVER: "postgres", ALLOW_DEMO_SEED: true }); }).not.toThrow();
  });
});

describe("demo seed and admin CLI", () => {
  let t: TestDb;
  beforeAll(async () => {
    t = await createTestDb();
    await seedDemo(t.db, { password: DEMO_PASSWORD });
  });
  afterAll(async () => {
    resetTestAuth();
    await t.close();
  });

  const total = async (table: typeof schema.materials | typeof schema.machines | typeof schema.user) =>
    one(await t.db.select({ n: count() }).from(table)).n;

  it("is idempotent", async () => {
    const before = [await total(schema.materials), await total(schema.machines), await total(schema.user)];
    const again = await seedDemo(t.db, { password: DEMO_PASSWORD });
    expect(again.users).toEqual([]);
    expect([await total(schema.materials), await total(schema.machines), await total(schema.user)]).toEqual(before);
    expect(before).toEqual([demoMaterials.length, demoMachines.length, 9]);
  });

  it("gives staff exactly their role and no customer record; customers get a linked record", async () => {
    const prepress = await findUserIdByEmail(t.db, `prepress@${DEMO_EMAIL_DOMAIN}`);
    const roles = await t.db.select().from(schema.userRoles).where(eq(schema.userRoles.userId, prepress ?? ""));
    expect(roles.map((r) => r.role)).toEqual(["prepress"]);
    expect(await t.db.select().from(schema.customerUsers).where(eq(schema.customerUsers.userId, prepress ?? ""))).toEqual([]);

    const customerId = await findUserIdByEmail(t.db, `kopikita@${DEMO_EMAIL_DOMAIN}`);
    const linked = await t.db
      .select({ company: schema.customers.company })
      .from(schema.customerUsers)
      .innerJoin(schema.customers, eq(schema.customers.id, schema.customerUsers.customerId))
      .where(eq(schema.customerUsers.userId, customerId ?? ""));
    expect(linked).toEqual([{ company: "Kopi Kita Roastery Sdn Bhd" }]);
  });

  it("publishes price book version 1 and the default settings", async () => {
    expect((await t.db.select().from(schema.priceBookVersions)).map((v) => v.version)).toEqual([1]);
    const tax = one(await t.db.select().from(schema.settings).where(eq(schema.settings.key, "tax.rate_bp")));
    expect(tax.value).toBe(600);
  });

  it("creates users that sign in through Better Auth with their seeded roles", async () => {
    const auth = useTestAuth(t);
    const res = await authRequest(auth, "/sign-in/email", {
      body: { email: `accounts@${DEMO_EMAIL_DOMAIN}`, password: DEMO_PASSWORD },
    });
    expect(res.status).toBe(200);
    const actor = await getActor(withCookie(res.cookie));
    expect([...(actor?.roles ?? [])]).toEqual(["accounts"]);
    expect(actor?.customerId).toBeNull();
  });

  it("creates a new admin who can sign in, and audits it", async () => {
    const auth = useTestAuth(t);
    const result = await createAdmin(t.db, { email: "Owner@Example.com", name: "Owner", password: "a-strong-admin-password" });
    expect(result.created).toBe(true);
    const res = await authRequest(auth, "/sign-in/email", {
      body: { email: "owner@example.com", password: "a-strong-admin-password" },
    });
    expect(res.status).toBe(200);
    const actor = await getActor(withCookie(res.cookie));
    expect([...(actor?.roles ?? [])]).toEqual(["admin"]);
    const audits = await t.db.select().from(schema.auditLog).where(eq(schema.auditLog.entityId, result.userId));
    expect(audits.map((a) => a.action)).toContain("user.admin_created");
  });

  it("promotes an existing user without touching their password or other roles", async () => {
    const auth = useTestAuth(t);
    const { email } = await signUp(auth);
    const result = await createAdmin(t.db, { email, name: "ignored" });
    expect(result.created).toBe(false);
    const roles = await t.db.select().from(schema.userRoles).where(eq(schema.userRoles.userId, result.userId));
    expect(roles.map((r) => r.role).sort()).toEqual(["admin", "customer"]);
  });

  it("refuses to create an admin with a weak or missing password", async () => {
    await expect(createAdmin(t.db, { email: "weak@example.com", name: "W", password: "short" })).rejects.toThrow(/10–128/);
    await expect(createAdmin(t.db, { email: "nopass@example.com", name: "N" })).rejects.toThrow(/password is required/);
    expect(await findUserIdByEmail(t.db, "weak@example.com")).toBeUndefined();
  });
});

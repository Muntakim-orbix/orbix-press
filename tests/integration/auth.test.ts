import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { memoryOutbox } from "@/server/adapters/email";
import { createAuth, type Auth } from "@/server/auth/auth";
import { getActor, loadActor } from "@/server/auth/session";
import { schema } from "@/server/db";
import { ensureProvisioned } from "@/server/services/accounts";
import { createTestDb, type TestDb } from "./helpers/db";
import { makeUser } from "./helpers/factories";
import {
  authRequest,
  BASE,
  PASSWORD,
  resetTestAuth,
  signUp,
  uniqueEmail,
  useTestAuth,
  withCookie,
} from "./helpers/auth";

let t: TestDb;
let auth: Auth;
beforeAll(async () => {
  t = await createTestDb();
  auth = useTestAuth(t);
});
afterAll(async () => {
  resetTestAuth();
  await t.close();
});

describe("sign-up", () => {
  it("creates the user with the customer role, a linked customer record and an audit row", async () => {
    const { status, email } = await signUp(auth);
    expect(status).toBe(200);

    const [user] = await t.db.select().from(schema.user).where(eq(schema.user.email, email));
    expect(user).toBeDefined();
    const id = user?.id ?? "";
    const roles = await t.db.select().from(schema.userRoles).where(eq(schema.userRoles.userId, id));
    expect(roles.map((r) => r.role)).toEqual(["customer"]);
    const links = await t.db.select().from(schema.customerUsers).where(eq(schema.customerUsers.userId, id));
    expect(links).toHaveLength(1);
    const audits = await t.db.select().from(schema.auditLog).where(eq(schema.auditLog.entityId, id));
    expect(audits.map((a) => a.action)).toContain("account.provisioned");
  });

  it("sends a verification email and starts a session with hardened cookies", async () => {
    const { setCookies, email } = await signUp(auth);
    expect(memoryOutbox.some((m) => m.to === email && /verify/i.test(m.subject))).toBe(true);
    const session = setCookies.find((c) => c.includes("orbix.session_token="));
    expect(session).toBeDefined();
    expect(session).toMatch(/HttpOnly/i);
    expect(session).toMatch(/SameSite=Lax/i);
    expect(session).toMatch(/Path=\//);
  });

  it("rejects passwords shorter than 10 characters", async () => {
    const res = await authRequest(auth, "/sign-up/email", {
      body: { email: uniqueEmail(), password: "short-pw", name: "X" },
    });
    expect(res.status).toBe(400);
  });
});

describe("sign-in and sessions", () => {
  it("resolves the actor from the session cookie, with roles from the server", async () => {
    const { email } = await signUp(auth);
    const res = await authRequest(auth, "/sign-in/email", { body: { email, password: PASSWORD } });
    expect(res.status).toBe(200);
    const actor = await getActor(withCookie(res.cookie));
    expect(actor?.email).toBe(email);
    expect([...(actor?.roles ?? [])]).toEqual(["customer"]);
    expect(actor?.customerId).toEqual(expect.any(String));
    expect(actor?.emailVerified).toBe(false);
  });

  it("gives the same generic error for a wrong password and an unknown email", async () => {
    const { email } = await signUp(auth);
    const wrong = await authRequest(auth, "/sign-in/email", { body: { email, password: "wrong-password-1" } });
    const unknown = await authRequest(auth, "/sign-in/email", {
      body: { email: uniqueEmail(), password: "wrong-password-1" },
    });
    expect(wrong.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(wrong.body).toEqual(unknown.body);
  });

  it("refuses a forged session cookie", async () => {
    expect(await getActor(withCookie("orbix.session_token=forged.value"))).toBeNull();
  });

  it("revokes the session on sign-out", async () => {
    const { cookie } = await signUp(auth);
    expect(await getActor(withCookie(cookie))).not.toBeNull();
    const out = await authRequest(auth, "/sign-out", { body: {}, cookie });
    expect(out.status).toBe(200);
    expect(await getActor(withCookie(cookie))).toBeNull();
  });
});

describe("rate limiting (SEC-AU-3)", () => {
  it("returns 429 after 5 sign-in attempts per minute from one IP", async () => {
    const strict = createAuth(t.db, {
      baseURL: BASE,
      secret: "integration-test-secret-at-least-32-characters",
      rateLimit: "strict",
    });
    const attempt = () =>
      authRequest(strict, "/sign-in/email", {
        body: { email: uniqueEmail(), password: "wrong-password-1" },
        ip: "198.51.100.77",
      });
    const statuses: number[] = [];
    for (let i = 0; i < 6; i++) statuses.push((await attempt()).status);
    expect(statuses.slice(0, 5).every((s) => s === 401)).toBe(true);
    expect(statuses[5]).toBe(429);
    // A different IP is not affected.
    const other = await authRequest(strict, "/sign-in/email", {
      body: { email: uniqueEmail(), password: "wrong-password-1" },
      ip: "198.51.100.78",
    });
    expect(other.status).toBe(401);
  });
});

describe("provisioning self-heals and is idempotent", () => {
  it("repairs a user who has no roles and no customer record", async () => {
    const user = await makeUser(t.db); // inserted directly: no hook ran
    const actor = await loadActor(t.db, user);
    expect([...actor.roles]).toEqual(["customer"]);
    expect(actor.customerId).toEqual(expect.any(String));
  });

  it("never re-adds the customer role to a staff member who doesn't have it", async () => {
    const staff = await makeUser(t.db, { roles: ["production"] });
    const actor = await loadActor(t.db, staff);
    expect([...actor.roles]).toEqual(["production"]);
    expect(actor.customerId).toBeNull();
  });

  it("creates exactly one customer record under concurrent first requests", async () => {
    const user = await makeUser(t.db);
    const results = await Promise.all(Array.from({ length: 5 }, () => ensureProvisioned(t.db, user)));
    expect(new Set(results.map((r) => r.customerId)).size).toBe(1);
    const links = await t.db.select().from(schema.customerUsers).where(eq(schema.customerUsers.userId, user.id));
    expect(links).toHaveLength(1);
  });
});

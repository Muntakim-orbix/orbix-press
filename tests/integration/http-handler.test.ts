import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { z } from "zod";
import { conflict } from "@/server/http/errors";
import { route } from "@/server/http/handler";
import { GET as me } from "@/app/api/v1/me/route";
import { createTestDb, type TestDb } from "./helpers/db";
import { authRequest, BASE, resetTestAuth, signUp, uniqueEmail, useTestAuth } from "./helpers/auth";
import type { Auth } from "@/server/auth/auth";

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

const ctx = { params: Promise.resolve({}) };
const echo = route({
  auth: "optional",
  input: z.strictObject({ name: z.string().min(1).max(20) }),
  handler: ({ input }) => Promise.resolve({ hello: input.name }),
});
const secret = route({ auth: "required", handler: () => Promise.resolve({ ok: true }) });
const boom = route({
  auth: "optional",
  handler: () => Promise.reject(new Error("db password=hunter2 at /srv/app/internal.ts:42")),
});
const clash = route({ auth: "optional", handler: () => Promise.reject(conflict("Version mismatch.")) });

const post = (body: string, headers: Record<string, string> = {}) =>
  new Request(`${BASE}/api/v1/test`, {
    method: "POST",
    headers: { origin: BASE, "content-type": "application/json", ...headers },
    body,
  });

describe("same-origin and JSON-only mutations (SEC-HD-1)", () => {
  it("refuses a mutation with no Origin header", async () => {
    const req = new Request(`${BASE}/api/v1/test`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: '{"name":"a"}',
    });
    const res = await echo(req, ctx);
    expect(res.status).toBe(403);
  });

  it("refuses a mutation from a foreign origin", async () => {
    const res = await echo(post('{"name":"a"}', { origin: "https://evil.example" }), ctx);
    expect(res.status).toBe(403);
    expect(await res.json()).toMatchObject({ error: { code: "FORBIDDEN" } });
  });

  it("refuses a form-encoded or text/plain body (classic CSRF shapes)", async () => {
    const res = await echo(post("name=a", { "content-type": "text/plain" }), ctx);
    expect(res.status).toBe(415);
  });

  it("accepts a same-origin JSON mutation", async () => {
    const res = await echo(post('{"name":"Aisyah"}'), ctx);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ hello: "Aisyah" });
  });
});

describe("input validation (SEC-IN-1, SEC-IN-5)", () => {
  it("rejects malformed JSON", async () => {
    const res = await echo(post("{not json"), ctx);
    expect(res.status).toBe(400);
  });

  it("rejects unknown keys and reports the issue path", async () => {
    const res = await echo(post('{"name":"a","role":"admin"}'), ctx);
    expect(res.status).toBe(400);
    const body = (await res.json()) as { error: { code: string; details: unknown[] } };
    expect(body.error.code).toBe("VALIDATION");
    expect(body.error.details.length).toBeGreaterThan(0);
  });

  it("rejects prototype-pollution keys", async () => {
    const res = await echo(post('{"name":"a","__proto__":{"isAdmin":true}}'), ctx);
    expect(res.status).toBe(400);
  });

  it("rejects an oversized body with 413", async () => {
    const res = await echo(post(JSON.stringify({ name: "x".repeat(1_100_000) })), ctx);
    expect(res.status).toBe(413);
  });
});

describe("error envelope", () => {
  it("returns 401 for a required-auth route without a session", async () => {
    const res = await secret(new Request(`${BASE}/api/v1/secret`), ctx);
    expect(res.status).toBe(401);
    expect(await res.json()).toMatchObject({ error: { code: "UNAUTHORIZED" } });
  });

  it("maps typed errors to their status", async () => {
    const res = await clash(new Request(`${BASE}/api/v1/x`), ctx);
    expect(res.status).toBe(409);
    expect(await res.json()).toEqual({ error: { code: "CONFLICT", message: "Version mismatch." } });
  });

  it("never leaks internals from an unexpected error", async () => {
    const original = console.error;
    console.error = () => undefined; // the route logs server-side; keep test output clean
    try {
      const res = await boom(new Request(`${BASE}/api/v1/x`), ctx);
      expect(res.status).toBe(500);
      const text = await res.text();
      expect(JSON.parse(text)).toEqual({
        error: { code: "INTERNAL", message: "Something went wrong. Please try again." },
      });
      expect(text).not.toMatch(/hunter2|internal\.ts|\bat\b/);
    } finally {
      console.error = original;
    }
  });

  it("sets no-store and a request id on every API response (SEC-HD-3)", async () => {
    for (const res of [await echo(post('{"name":"a"}'), ctx), await secret(new Request(`${BASE}/x`), ctx)]) {
      expect(res.headers.get("cache-control")).toBe("no-store");
      expect(res.headers.get("x-request-id")).toMatch(/^[0-9a-f-]{36}$/);
    }
  });
});

describe("GET /api/v1/me", () => {
  it("returns null when signed out", async () => {
    const res = await me(new Request(`${BASE}/api/v1/me`), ctx);
    expect(await res.json()).toEqual({ user: null });
  });

  it("returns the server-side roles when signed in", async () => {
    const { cookie, email } = await signUp(auth);
    const res = await me(new Request(`${BASE}/api/v1/me`, { headers: { cookie: cookie ?? "" } }), ctx);
    expect(await res.json()).toMatchObject({
      user: { email, roles: ["customer"], isStaff: false, emailVerified: false },
    });
  });
});

describe("password reset does not reveal accounts (SEC-AU-2)", () => {
  it("answers identically for a registered and an unknown email", async () => {
    const { email } = await signUp(auth);
    const known = await authRequest(auth, "/request-password-reset", { body: { email, redirectTo: "/reset-password" } });
    const unknown = await authRequest(auth, "/request-password-reset", {
      body: { email: uniqueEmail(), redirectTo: "/reset-password" },
    });
    expect(known.status).toBe(200);
    expect(unknown.status).toBe(known.status);
    expect(unknown.body).toEqual(known.body);
  });
});

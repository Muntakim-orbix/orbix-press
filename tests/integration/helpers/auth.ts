import { randomUUID } from "node:crypto";
import { setEmailSenderForTests, memoryOutbox, memorySender } from "@/server/adapters/email";
import { createAuth, setAuthForTests, type Auth } from "@/server/auth/auth";
import { setDbForTests } from "@/server/db";
import { resetEnvCacheForTests } from "@/env";
import type { TestDb } from "./db";

export const BASE = "http://localhost:3000";
export const PASSWORD = "correct-horse-battery";

/** Wire the process-wide db/auth/email singletons to a test database. */
export function useTestAuth(t: TestDb, rateLimit: "strict" | "relaxed" = "relaxed"): Auth {
  process.env.APP_URL = BASE;
  resetEnvCacheForTests();
  setDbForTests(t.db);
  setEmailSenderForTests(memorySender);
  const auth = createAuth(t.db, {
    baseURL: BASE,
    secret: "integration-test-secret-at-least-32-characters",
    rateLimit,
  });
  setAuthForTests(auth);
  return auth;
}

export function resetTestAuth(): void {
  setAuthForTests(undefined);
  setDbForTests(undefined);
  setEmailSenderForTests(undefined);
  memoryOutbox.length = 0;
}

export type AuthResponse = { status: number; body: unknown; cookie: string | null; setCookies: string[] };

/** Call a Better Auth endpoint through its real HTTP handler. */
export async function authRequest(
  auth: Auth,
  path: string,
  opts: { body?: unknown; cookie?: string | null; ip?: string; method?: string } = {},
): Promise<AuthResponse> {
  const headers = new Headers({ origin: BASE, "x-forwarded-for": opts.ip ?? "203.0.113.10" });
  if (opts.body !== undefined) headers.set("content-type", "application/json");
  if (opts.cookie) headers.set("cookie", opts.cookie);
  const res = await auth.handler(
    new Request(`${BASE}/api/auth${path}`, {
      method: opts.method ?? (opts.body === undefined ? "GET" : "POST"),
      headers,
      ...(opts.body === undefined ? {} : { body: JSON.stringify(opts.body) }),
    }),
  );
  const setCookies = res.headers.getSetCookie();
  const session = setCookies.find((c) => c.includes("session_token="));
  const text = await res.text();
  let body: unknown = text;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    /* non-JSON body */
  }
  return { status: res.status, body, cookie: session ? session.split(";")[0] ?? null : null, setCookies };
}

export const uniqueEmail = () => `user-${randomUUID().slice(0, 8)}@test.invalid`;

export async function signUp(auth: Auth, email = uniqueEmail(), password = PASSWORD) {
  const res = await authRequest(auth, "/sign-up/email", { body: { email, password, name: "Aisyah Rahman" } });
  return { ...res, email };
}

/** Request headers carrying a session cookie, for getActor(). */
export const withCookie = (cookie: string | null) => new Headers(cookie ? { cookie } : {});

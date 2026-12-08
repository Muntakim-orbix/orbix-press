import { describe, expect, it } from "vitest";
import { parseEnv } from "@/env";

const strong = "x".repeat(40);
const prod = {
  APP_ENV: "production",
  NODE_ENV: "production",
  APP_URL: "https://press.example.com",
  DATABASE_URL: "postgres://u:p@db/x",
  DATABASE_URL_UNPOOLED: "postgres://u:p@db/x",
  BETTER_AUTH_SECRET: strong,
  BLOB_READ_WRITE_TOKEN: "t",
  RESEND_API_KEY: "k",
  EMAIL_FROM: "ORBIX <noreply@press.example.com>",
  CRON_SECRET: "c",
  DB_DRIVER: "postgres",
  BLOB_DRIVER: "vercel",
  EMAIL_DRIVER: "resend",
} as const;

describe("environment validation (06-PRODUCTION-READINESS.md §2)", () => {
  it("accepts a complete production configuration", () => {
    expect(parseEnv({ ...prod }).APP_ENV).toBe("production");
  });

  it("refuses to boot production without required secrets", () => {
    const missing: Record<string, string> = { ...prod };
    delete missing.BETTER_AUTH_SECRET;
    expect(() => parseEnv(missing)).toThrow(/BETTER_AUTH_SECRET/);
  });

  it("refuses a weak auth secret in production", () => {
    expect(() => parseEnv({ ...prod, BETTER_AUTH_SECRET: "short" })).toThrow(/at least 32/);
  });

  it("refuses development drivers in production", () => {
    expect(() => parseEnv({ ...prod, DB_DRIVER: "pglite" })).toThrow(/DB_DRIVER/);
    expect(() => parseEnv({ ...prod, EMAIL_DRIVER: "console" })).toThrow(/EMAIL_DRIVER/);
    expect(() => parseEnv({ ...prod, BLOB_DRIVER: "fs" })).toThrow(/BLOB_DRIVER/);
  });

  it("forbids demo seeding in production but allows it on previews", () => {
    expect(() => parseEnv({ ...prod, ALLOW_DEMO_SEED: "true" })).toThrow(/ALLOW_DEMO_SEED/);
    expect(parseEnv({ ...prod, APP_ENV: "preview", ALLOW_DEMO_SEED: "true" }).ALLOW_DEMO_SEED).toBe(true);
  });

  it("does not apply production rules to e2e runs of a production build", () => {
    const env = parseEnv({ NODE_ENV: "production", APP_ENV: "e2e" });
    expect(env.APP_ENV).toBe("e2e");
    expect(env.DB_DRIVER).toBe("pglite");
  });

  it("treats empty values (KEY= in a .env file) as unset", () => {
    const env = parseEnv({ NODE_ENV: "development", APP_ENV: "", SENTRY_DSN: "", DB_DRIVER: "" });
    expect(env.APP_ENV).toBe("local");
    expect(env.SENTRY_DSN).toBeUndefined();
    expect(env.DB_DRIVER).toBe("pglite");
  });

  it("derives the app environment from Vercel when APP_ENV is unset", () => {
    expect(parseEnv({ NODE_ENV: "production", VERCEL_ENV: "preview", ...pick() }).APP_ENV).toBe("preview");
    expect(parseEnv({ NODE_ENV: "development" }).APP_ENV).toBe("local");
  });
});

/** Production-grade values for an env that will be validated strictly. */
function pick() {
  const rest: Record<string, string> = { ...prod };
  delete rest.APP_ENV;
  delete rest.NODE_ENV;
  return rest;
}

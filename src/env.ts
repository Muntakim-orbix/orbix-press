import "server-only";
import { z } from "zod";

const booleanEnv = z
  .enum(["true", "false"])
  .default("false")
  .transform((value) => value === "true");

/**
 * Where the app is running. NODE_ENV alone can't tell us: `next start` (e2e) and
 * Vercel preview deployments both run with NODE_ENV=production.
 * Strict requirements apply only to `preview` and `production`.
 */
export const appEnvs = ["local", "test", "e2e", "preview", "production"] as const;
export type AppEnv = (typeof appEnvs)[number];

const envSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    APP_ENV: z.enum(appEnvs).optional(),
    VERCEL_ENV: z.enum(["production", "preview", "development"]).optional(),
    APP_URL: z.url().optional(),
    DATABASE_URL: z.string().min(1).optional(),
    DATABASE_URL_UNPOOLED: z.string().min(1).optional(),
    PGLITE_DATA_DIR: z.string().min(1).optional(),
    BETTER_AUTH_SECRET: z.string().min(1).optional(),
    BLOB_READ_WRITE_TOKEN: z.string().min(1).optional(),
    RESEND_API_KEY: z.string().min(1).optional(),
    EMAIL_FROM: z.string().min(1).optional(),
    CRON_SECRET: z.string().min(1).optional(),
    SENTRY_DSN: z.string().min(1).optional(),
    NEXT_PUBLIC_SENTRY_DSN: z.string().min(1).optional(),
    NEXT_PUBLIC_BLOB_HOST: z.string().min(1).optional(),
    UPSTASH_REDIS_REST_URL: z.url().optional(),
    UPSTASH_REDIS_REST_TOKEN: z.string().min(1).optional(),
    HIBP_ENABLED: booleanEnv,
    LOG_LEVEL: z
      .enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"])
      .default("info"),
    ALLOW_DEMO_SEED: booleanEnv,
    BLOB_DRIVER: z.enum(["fs", "vercel", "memory"]).default("fs"),
    EMAIL_DRIVER: z.enum(["console", "resend", "memory"]).default("console"),
    DB_DRIVER: z.enum(["pglite", "postgres"]).default("pglite"),
    TEST_DATABASE_URL: z.string().min(1).optional(),
  })
  .transform((env) => ({ ...env, APP_ENV: resolveAppEnv(env) }))
  .superRefine((env, context) => {
    const issue = (path: string, message: string) => {
      context.addIssue({ code: "custom", path: [path], message });
    };
    if (env.APP_ENV !== "production" && env.APP_ENV !== "preview") return;

    const required = [
      "APP_URL",
      "DATABASE_URL",
      "DATABASE_URL_UNPOOLED",
      "BETTER_AUTH_SECRET",
      "BLOB_READ_WRITE_TOKEN",
      "RESEND_API_KEY",
      "EMAIL_FROM",
      "CRON_SECRET",
    ] as const;
    for (const key of required) {
      if (!env[key]) issue(key, `${key} is required in ${env.APP_ENV}`);
    }
    if ((env.BETTER_AUTH_SECRET?.length ?? 0) < 32) {
      issue("BETTER_AUTH_SECRET", "BETTER_AUTH_SECRET must be at least 32 characters");
    }
    if (env.DB_DRIVER !== "postgres") issue("DB_DRIVER", "DB_DRIVER must be postgres");
    if (env.BLOB_DRIVER !== "vercel") issue("BLOB_DRIVER", "BLOB_DRIVER must be vercel");
    if (env.EMAIL_DRIVER !== "resend") issue("EMAIL_DRIVER", "EMAIL_DRIVER must be resend");
    if (env.APP_ENV === "production" && env.ALLOW_DEMO_SEED) {
      issue("ALLOW_DEMO_SEED", "ALLOW_DEMO_SEED must be false in production");
    }
  });

function resolveAppEnv(env: {
  APP_ENV?: AppEnv | undefined;
  VERCEL_ENV?: string | undefined;
  NODE_ENV: string;
}): AppEnv {
  if (env.APP_ENV) return env.APP_ENV;
  if (env.VERCEL_ENV === "production") return "production";
  if (env.VERCEL_ENV === "preview") return "preview";
  if (env.NODE_ENV === "test") return "test";
  return "local";
}

export type Env = z.output<typeof envSchema>;

export function parseEnv(input: Readonly<Record<string, string | undefined>> = process.env): Env {
  // `KEY=` in a .env file means "not set", as it does for dotenv tooling.
  const present = Object.fromEntries(Object.entries(input).filter(([, value]) => value !== ""));
  return envSchema.parse(present);
}

let cached: Env | undefined;

export function getEnv(): Env {
  cached ??= parseEnv();
  return cached;
}

/** Test-only: forget the cached environment so a test can change process.env. */
export function resetEnvCacheForTests(): void {
  cached = undefined;
}

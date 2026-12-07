import "server-only";
import { z } from "zod";

const booleanEnv = z
  .enum(["true", "false"])
  .default("false")
  .transform((value) => value === "true");

const envSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    APP_URL: z.url().optional(),
    DATABASE_URL: z.string().min(1).optional(),
    DATABASE_URL_UNPOOLED: z.string().min(1).optional(),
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
    DB_DRIVER: z.enum(["pglite", "postgres", "neon"]).default("pglite"),
    TEST_DATABASE_URL: z.string().min(1).optional(),
    E2E_PASSWORD: z.string().min(1).optional(),
  })
  .superRefine((env, context) => {
    if (env.NODE_ENV !== "production") return;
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
      if (!env[key]) {
        context.addIssue({
          code: "custom",
          path: [key],
          message: `${key} is required in production`,
        });
      }
    }
    if ((env.BETTER_AUTH_SECRET?.length ?? 0) < 32) {
      context.addIssue({
        code: "custom",
        path: ["BETTER_AUTH_SECRET"],
        message: "BETTER_AUTH_SECRET must be at least 32 bytes",
      });
    }
    if (env.ALLOW_DEMO_SEED) {
      context.addIssue({
        code: "custom",
        path: ["ALLOW_DEMO_SEED"],
        message: "ALLOW_DEMO_SEED must be false in production",
      });
    }
  });

export type Env = z.infer<typeof envSchema>;

export function parseEnv(input: NodeJS.ProcessEnv = process.env): Env {
  return envSchema.parse(input);
}

let cached: Env | undefined;

export function getEnv(): Env {
  cached ??= parseEnv();
  return cached;
}

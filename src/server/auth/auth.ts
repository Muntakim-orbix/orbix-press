import "server-only";
import { betterAuth, type BetterAuthOptions } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { getEnv } from "@/env";
import { getDb, schema, type Db } from "@/server/db";
import { getEmailSender } from "@/server/adapters/email";
import { ensureProvisioned } from "@/server/services/accounts";

/** Local/test only. src/env.ts refuses to boot preview/production without a real secret. */
const DEV_SECRET = "orbix-local-development-secret-not-for-production-use";

export const PASSWORD_MIN = 10;
export const PASSWORD_MAX = 128;

/** SEC-AU-3. "relaxed" exists for e2e, which signs up many accounts from one IP. */
export function rateLimitRules(mode: "strict" | "relaxed") {
  const scale = mode === "strict" ? 1 : 50;
  return {
    "/sign-in/email": { window: 60, max: 5 * scale },
    "/sign-up/email": { window: 3600, max: 5 * scale },
    "/request-password-reset": { window: 3600, max: 3 * scale },
    "/send-verification-email": { window: 3600, max: 3 * scale },
  };
}

export type AuthConfig = {
  baseURL: string;
  secret: string;
  rateLimit: "strict" | "relaxed";
};

export function defaultAuthConfig(): AuthConfig {
  const env = getEnv();
  return {
    baseURL: env.APP_URL ?? "http://localhost:3000",
    secret: env.BETTER_AUTH_SECRET ?? DEV_SECRET,
    rateLimit: env.APP_ENV === "e2e" ? "relaxed" : "strict",
  };
}

export function buildAuthOptions(db: Db, config: AuthConfig) {
  const email = () => getEmailSender();
  return {
    appName: "ORBIX Press",
    baseURL: config.baseURL,
    secret: config.secret,
    trustedOrigins: [config.baseURL],
    database: drizzleAdapter(db, {
      provider: "pg",
      transaction: true,
      schema: {
        user: schema.user,
        session: schema.session,
        account: schema.account,
        verification: schema.verification,
        rateLimit: schema.rateLimit,
      },
    }),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: PASSWORD_MIN,
      maxPasswordLength: PASSWORD_MAX,
      // Verification gates ordering and proof approval (SEC-AU-4), not sign-in:
      // a guest who signs up at Export must get their file immediately.
      requireEmailVerification: false,
      autoSignIn: true,
      revokeSessionsOnPasswordReset: true, // SEC-AU-5
      sendResetPassword: async ({ user, url }) => {
        await email().send({
          to: user.email,
          subject: "Reset your ORBIX Press password",
          text: `Someone asked to reset the password for this account.\n\nReset it here (the link expires in 1 hour):\n${url}\n\nIf this wasn't you, ignore this email; your password won't change.`,
        });
      },
    },
    emailVerification: {
      sendOnSignUp: true,
      autoSignInAfterVerification: true,
      sendVerificationEmail: async ({ user, url }) => {
        await email().send({
          to: user.email,
          subject: "Verify your ORBIX Press email",
          text: `Welcome to ORBIX Press.\n\nVerify your email address to place orders and approve proofs:\n${url}`,
        });
      },
    },
    session: {
      expiresIn: 60 * 60 * 24 * 7, // SEC-SE-2
      updateAge: 60 * 60 * 24,
      freshAge: 60 * 15, // SEC-AU-6: sensitive staff actions need a recent sign-in
    },
    rateLimit: {
      enabled: true,
      storage: "database",
      window: 60,
      max: 100,
      customRules: rateLimitRules(config.rateLimit),
    },
    advanced: {
      cookiePrefix: "orbix",
      useSecureCookies: config.baseURL.startsWith("https://"),
      defaultCookieAttributes: { httpOnly: true, sameSite: "lax", path: "/" },
    },
    databaseHooks: {
      user: {
        create: {
          after: async (user) => {
            await ensureProvisioned(db, user);
          },
        },
      },
    },
  } satisfies BetterAuthOptions;
}

export function createAuth(db: Db, config: AuthConfig = defaultAuthConfig()) {
  return betterAuth(buildAuthOptions(db, config));
}

export type Auth = ReturnType<typeof createAuth>;

let authPromise: Promise<Auth> | undefined;

export function getAuth(): Promise<Auth> {
  authPromise ??= getDb().then((db) => createAuth(db));
  return authPromise;
}

/** Test-only: route the process-wide auth through a test instance. */
export function setAuthForTests(auth: Auth | undefined): void {
  authPromise = auth ? Promise.resolve(auth) : undefined;
}

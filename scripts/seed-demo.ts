/**
 * Demo data for local development, e2e and previews: `npm run db:seed`.
 * Refuses production. Demo users share DEMO_PASSWORD (default below, local only).
 */
import { getEnv } from "@/env";
import { getDb } from "@/server/db";
import { DEMO_EMAIL_DOMAIN } from "@/server/ops/demo-catalog";
import { assertDemoSeedAllowed, seedDemo } from "@/server/ops/seed-demo";

async function main(): Promise<void> {
  const env = getEnv();
  assertDemoSeedAllowed(env);
  const password = process.env.DEMO_PASSWORD || "orbix-demo-password";
  const summary = await seedDemo(await getDb(), { password });
  console.log(`Seeded demo data. New users: ${String(summary.users.length)}, already present: ${String(summary.skippedUsers.length)}.`);
  if (summary.users.length > 0) {
    console.log(`Sign in as <role>@${DEMO_EMAIL_DOMAIN} (admin, sales, prepress, production, finishing, dispatch, accounts)`);
    console.log(`or kopikita@${DEMO_EMAIL_DOMAIN} / bintang@${DEMO_EMAIL_DOMAIN} (customers).`);
    if (!process.env.DEMO_PASSWORD) console.log("Password: orbix-demo-password");
  }
  process.exit(0);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});

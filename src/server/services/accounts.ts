import "server-only";
import { eq, sql } from "drizzle-orm";
import { schema, type Db } from "@/server/db";
import type { Role } from "@/server/auth/permissions";
import { audit } from "./audit";

export type AccountSnapshot = { roles: Role[]; customerId: string | null };

/**
 * Make sure a signed-up user has what the app needs: the `customer` role and a
 * linked customer record. Idempotent and safe to call concurrently.
 *
 * Better Auth runs `user.create.after` hooks only after the user row commits, so
 * user creation and provisioning can't share one transaction. Instead this runs
 * from that hook AND from session resolution, so an account left half-provisioned
 * (a crash between the two steps) repairs itself on its next request.
 *
 * A user with no roles gets `customer`. Users who already have roles keep exactly
 * those: an admin who removed someone's customer role must not see it come back.
 */
export async function ensureProvisioned(
  db: Db,
  user: { id: string; email: string; name: string },
): Promise<AccountSnapshot> {
  return db.transaction(async (tx) => {
    // Serialise concurrent first requests for the same user.
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`provision:${user.id}`}))`);

    let roles = (
      await tx.select({ role: schema.userRoles.role }).from(schema.userRoles).where(eq(schema.userRoles.userId, user.id))
    ).map((r) => r.role);
    if (roles.length === 0) {
      await tx.insert(schema.userRoles).values({ userId: user.id, role: "customer" }).onConflictDoNothing();
      roles = ["customer"];
    }

    const [link] = await tx
      .select({ customerId: schema.customerUsers.customerId })
      .from(schema.customerUsers)
      .where(eq(schema.customerUsers.userId, user.id))
      .limit(1);
    if (link) return { roles, customerId: link.customerId };
    if (!roles.includes("customer")) return { roles, customerId: null };

    const [customer] = await tx
      .insert(schema.customers)
      .values({ name: user.name, email: user.email })
      .returning({ id: schema.customers.id });
    if (!customer) throw new Error("customer insert returned nothing");
    await tx.insert(schema.customerUsers).values({ customerId: customer.id, userId: user.id });
    await audit(tx, {
      actorUserId: user.id,
      action: "account.provisioned",
      entity: "user",
      entityId: user.id,
      after: { roles, customerId: customer.id },
    });
    return { roles, customerId: customer.id };
  });
}

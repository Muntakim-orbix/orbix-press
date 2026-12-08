import "server-only";
import { randomBytes } from "node:crypto";
import { hashPassword } from "better-auth/crypto";
import { eq } from "drizzle-orm";
import { PASSWORD_MAX, PASSWORD_MIN } from "@/server/auth/auth";
import type { Role } from "@/server/auth/permissions";
import { schema, type DbOrTx } from "@/server/db";

export type NewUser = {
  email: string;
  name: string;
  password: string;
  roles: readonly Role[];
  /** Extra customer-record fields, used when roles include "customer". */
  customer?: { company?: string; phone?: string };
};

export function assertPasswordPolicy(password: string): void {
  if (password.length < PASSWORD_MIN || password.length > PASSWORD_MAX) {
    throw new Error(`Password must be ${String(PASSWORD_MIN)}–${String(PASSWORD_MAX)} characters.`);
  }
}

/**
 * Create a verified email/password user outside the sign-up flow (CLI and demo seed).
 * Writes the same rows Better Auth's sign-up writes (user + "credential" account with a
 * Better Auth password hash), so the user signs in normally. Sign-up hooks don't run:
 * the caller chooses the roles, and customer rows are created only for customers.
 */
export async function createPasswordUser(db: DbOrTx, input: NewUser): Promise<string> {
  assertPasswordPolicy(input.password);
  const email = input.email.trim().toLowerCase();
  const id = randomBytes(16).toString("hex");
  const now = new Date();
  await db.insert(schema.user).values({ id, email, name: input.name, emailVerified: true, createdAt: now, updatedAt: now });
  await db.insert(schema.account).values({
    id: randomBytes(16).toString("hex"),
    userId: id,
    accountId: id,
    providerId: "credential",
    password: await hashPassword(input.password),
    createdAt: now,
    updatedAt: now,
  });
  await grantRoles(db, id, input.roles);
  if (input.roles.includes("customer")) {
    const [customer] = await db
      .insert(schema.customers)
      .values({ name: input.name, email, company: input.customer?.company ?? null, phone: input.customer?.phone ?? null })
      .returning({ id: schema.customers.id });
    if (!customer) throw new Error("Customer insert returned no row.");
    await db.insert(schema.customerUsers).values({ customerId: customer.id, userId: id });
  }
  return id;
}

export async function grantRoles(db: DbOrTx, userId: string, roles: readonly Role[]): Promise<void> {
  if (roles.length === 0) return;
  await db
    .insert(schema.userRoles)
    .values(roles.map((role) => ({ userId, role })))
    .onConflictDoNothing();
}

export async function findUserIdByEmail(db: DbOrTx, email: string): Promise<string | undefined> {
  const [row] = await db
    .select({ id: schema.user.id })
    .from(schema.user)
    .where(eq(schema.user.email, email.trim().toLowerCase()));
  return row?.id;
}

import "server-only";
import { eq } from "drizzle-orm";
import { getDb, schema, type Db } from "@/server/db";
import { ensureProvisioned } from "@/server/services/accounts";
import { unauthorized } from "@/server/http/errors";
import { getAuth } from "./auth";
import type { Role } from "./permissions";

/** The authenticated caller, as every service sees it. Roles come only from the server. */
export type Actor = {
  userId: string;
  email: string;
  name: string;
  emailVerified: boolean;
  roles: ReadonlySet<Role>;
  /** The customer account this user acts for; null for staff without one. */
  customerId: string | null;
};

/** The signed-in actor for these request headers, or null when there is no valid session. */
export async function getActor(headers: Headers): Promise<Actor | null> {
  const auth = await getAuth();
  const session = await auth.api.getSession({ headers });
  if (!session) return null;
  return loadActor(await getDb(), session.user);
}

export async function requireActor(headers: Headers): Promise<Actor> {
  const actor = await getActor(headers);
  if (!actor) throw unauthorized();
  return actor;
}

/** Roles and customer link for a user, repairing a half-provisioned account on the way. */
export async function loadActor(
  db: Db,
  user: { id: string; email: string; name: string; emailVerified: boolean },
): Promise<Actor> {
  const [roleRows, [link]] = await Promise.all([
    db.select({ role: schema.userRoles.role }).from(schema.userRoles).where(eq(schema.userRoles.userId, user.id)),
    db
      .select({ customerId: schema.customerUsers.customerId })
      .from(schema.customerUsers)
      .where(eq(schema.customerUsers.userId, user.id))
      .limit(1),
  ]);
  let roles = roleRows.map((r) => r.role);
  let customerId = link?.customerId ?? null;
  if (roles.length === 0 || (roles.includes("customer") && !customerId)) {
    ({ roles, customerId } = await ensureProvisioned(db, user));
  }
  return {
    userId: user.id,
    email: user.email,
    name: user.name,
    emailVerified: user.emailVerified,
    roles: new Set(roles),
    customerId,
  };
}

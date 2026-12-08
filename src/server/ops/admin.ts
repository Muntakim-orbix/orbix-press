import "server-only";
import type { Db } from "@/server/db";
import { audit } from "@/server/services/audit";
import { createPasswordUser, findUserIdByEmail, grantRoles } from "./users";

export type AdminResult = { userId: string; created: boolean };

/**
 * `npm run admin:create`: the only way to create the first admin (01-DOMAIN.md §1).
 * An existing account is promoted (its password is left alone); otherwise a verified
 * account is created with the given password.
 */
export async function createAdmin(
  db: Db,
  input: { email: string; name: string; password?: string },
): Promise<AdminResult> {
  return db.transaction(async (tx) => {
    const existing = await findUserIdByEmail(tx, input.email);
    if (existing) {
      await grantRoles(tx, existing, ["admin"]);
      await audit(tx, { actorUserId: null, action: "user.admin_granted", entity: "user", entityId: existing, after: { via: "cli" } });
      return { userId: existing, created: false };
    }
    if (!input.password) throw new Error("A password is required to create a new admin.");
    const userId = await createPasswordUser(tx, { ...input, password: input.password, roles: ["admin"] });
    await audit(tx, { actorUserId: null, action: "user.admin_created", entity: "user", entityId: userId, after: { via: "cli" } });
    return { userId, created: true };
  });
}

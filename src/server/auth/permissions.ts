/**
 * The permission matrix from docs/production/01-DOMAIN.md §1, as data.
 * Pure module (no server-only imports) so the client can mirror menu visibility,
 * but the server is the only place a decision counts.
 */

export const roles = [
  "customer",
  "sales",
  "prepress",
  "production",
  "finishing",
  "dispatch",
  "accounts",
  "admin",
] as const;
export type Role = (typeof roles)[number];

export type StaffRole = Exclude<Role, "customer">;
export const staffRoles = roles.filter((r): r is StaffRole => r !== "customer");

/** `own` = only rows linked to the actor's customer account; `all` = every row. */
export type Scope = "all" | "own";

const STAFF = staffRoles.map((r) => [r, "all"] as const);
const grant = (...entries: (readonly [Role, Scope])[]) =>
  Object.fromEntries(entries) as Partial<Record<Role, Scope>>;
const all = (...rs: Role[]) => rs.map((r) => [r, "all"] as const);

export const PERMISSIONS = {
  "staff.access": grant(...STAFF),
  "design.manage": grant(["customer", "own"], ...all("sales", "prepress", "admin")),
  "quote.read": grant(["customer", "own"], ...all("sales", "accounts", "admin")),
  // Customers may only create *instant* quotes; the quotes service enforces the source.
  "quote.create": grant(["customer", "own"], ...all("sales", "admin")),
  "quote.send": grant(...all("sales", "admin")),
  // Sales accept on a customer's behalf only with a PO number or evidence (service rule).
  "quote.accept": grant(["customer", "own"], ...all("sales", "admin")),
  "job.read": grant(["customer", "own"], ...STAFF),
  "job.create": grant(...all("sales", "admin")),
  "job.update_meta": grant(...all("sales", "admin")),
  "job.assign": grant(...all("sales", "admin")),
  "job.hold": grant(...all("sales", "admin")),
  "job.cancel": grant(...all("sales", "admin")),
  "money.read": grant(["customer", "own"], ...all("sales", "accounts", "admin")),
  "inventory.read": grant(...STAFF),
  "inventory.adjust": grant(...all("production", "admin")),
  "inventory.receive": grant(...all("production", "admin")),
  "artwork.upload": grant(["customer", "own"], ...all("sales", "prepress", "admin")),
  "preflight.run": grant(...all("prepress", "admin")),
  "preflight.override": grant(...all("prepress", "admin")),
  "proof.create": grant(...all("prepress", "admin")),
  "proof.decide": grant(["customer", "own"], ...all("sales", "admin")),
  "imposition.manage": grant(...all("prepress", "admin")),
  "plates.mark_ready": grant(...all("prepress", "admin")),
  "machine.manage": grant(...all("production", "admin")),
  "schedule.manage": grant(...all("production", "admin")),
  "pressrun.log": grant(...all("production", "admin")),
  "finishing.log": grant(...all("production", "finishing", "admin")),
  "dispatch.manage": grant(...all("dispatch", "admin")),
  "invoice.manage": grant(...all("accounts", "admin")),
  "payment.record": grant(...all("accounts", "admin")),
  "customer.manage": grant(...all("sales", "accounts", "admin")),
  "user.manage": grant(...all("admin")),
  "settings.manage": grant(...all("admin")),
  "pricebook.manage": grant(...all("admin")),
  "audit.read": grant(...all("admin")),
} as const satisfies Record<string, Partial<Record<Role, Scope>>>;

export type Permission = keyof typeof PERMISSIONS;
export const permissions = Object.keys(PERMISSIONS) as Permission[];

/** The minimum an authorization decision needs to know about the caller. */
export type Subject = { roles: ReadonlySet<Role> | readonly Role[] };

/**
 * The broadest scope any of the subject's roles grants for `permission`,
 * or null when none does. Multi-role users get the union.
 */
export function can(subject: Subject, permission: Permission): Scope | null {
  const grants: Partial<Record<Role, Scope>> = PERMISSIONS[permission];
  let best: Scope | null = null;
  for (const role of subject.roles) {
    const scope = grants[role];
    if (scope === "all") return "all";
    if (scope === "own") best = "own";
  }
  return best;
}

export function isStaff(subject: Subject): boolean {
  return can(subject, "staff.access") === "all";
}

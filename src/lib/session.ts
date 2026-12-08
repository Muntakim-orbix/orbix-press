import type { UserRole } from "@/types/press";

/** What GET /api/v1/me returns for a signed-in user. */
export type SessionUser = {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  roles: string[];
  isStaff: boolean;
};

/** The legacy staff portal's three views (Operations, Pre-Press, Accounts). */
export type StaffView = "admin" | "design" | "accounts";
export type Workspace = "customer" | StaffView;

const OPERATIONS_ROLES = ["sales", "production", "finishing", "dispatch"];

/**
 * Staff portal views a user may open, from their server roles. The views show
 * client-side demo data until Phases 3–5 move them to the API; the server still
 * authorises every API call on its own.
 */
export function staffViewsFor(roles: readonly string[]): StaffView[] {
  if (roles.includes("admin")) return ["admin", "design", "accounts"];
  const views: StaffView[] = [];
  if (roles.some((r) => OPERATIONS_ROLES.includes(r))) views.push("admin");
  if (roles.includes("prepress")) views.push("design");
  if (roles.includes("accounts")) views.push("accounts");
  return views;
}

/** Map the session to the legacy UI role that existing components branch on. */
export function legacyRole(user: SessionUser | null): UserRole {
  if (!user) return "guest";
  return staffViewsFor(user.roles)[0] ?? "customer";
}

export function canOpenWorkspace(user: SessionUser | null, workspace: Workspace): boolean {
  if (!user) return false;
  if (workspace === "customer") return true;
  return staffViewsFor(user.roles).includes(workspace);
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter((p) => !/^(bin|binti|a\/l|a\/p)$/i.test(p));
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase() || "?";
}

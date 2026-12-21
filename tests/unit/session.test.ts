import { describe, expect, it } from "vitest";
import { canOpenWorkspace, initials, legacyRole, staffViewsFor, type SessionUser } from "@/lib/session";

const user = (...roles: string[]): SessionUser => ({
  id: "u1", name: "Aisyah Rahman", email: "a@example.com", emailVerified: true, roles, isStaff: roles.some((r) => r !== "customer"),
});

describe("session → legacy UI role", () => {
  it("treats no session as a guest", () => {
    expect(legacyRole(null)).toBe("guest");
    expect(canOpenWorkspace(null, "customer")).toBe(false);
  });

  it("keeps customers out of every staff view", () => {
    expect(legacyRole(user("customer"))).toBe("customer");
    expect(staffViewsFor(["customer"])).toEqual([]);
    for (const w of ["admin", "design", "accounts"] as const) expect(canOpenWorkspace(user("customer"), w)).toBe(false);
    expect(canOpenWorkspace(user("customer"), "customer")).toBe(true);
  });

  it("maps each staff role to its view only", () => {
    expect(staffViewsFor(["prepress"])).toEqual(["design"]);
    expect(staffViewsFor(["accounts"])).toEqual(["accounts"]);
    for (const r of ["sales", "production", "finishing", "dispatch"]) expect(staffViewsFor([r]), r).toEqual(["admin"]);
    expect(legacyRole(user("accounts"))).toBe("accounts");
    expect(canOpenWorkspace(user("accounts"), "design")).toBe(false);
  });

  it("gives admins every view and multi-role staff the union", () => {
    expect(staffViewsFor(["admin"])).toEqual(["admin", "design", "accounts"]);
    expect(staffViewsFor(["customer", "prepress", "accounts"])).toEqual(["design", "accounts"]);
  });

  it("builds initials without Malay/Indian patronymic particles", () => {
    expect(initials("Nurul Huda binti Ismail")).toBe("NH");
    expect(initials("Muthu Kumar a/l Subramaniam")).toBe("MK");
    expect(initials("Lim")).toBe("L");
    expect(initials("  ")).toBe("?");
  });
});

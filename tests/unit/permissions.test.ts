import { describe, expect, it } from "vitest";
import { can, isStaff, PERMISSIONS, permissions, roles, staffRoles, type Role } from "@/server/auth/permissions";

const as = (...rs: Role[]) => ({ roles: rs });

describe("permission matrix (01-DOMAIN.md §1)", () => {
  it("grants every permission to at least one role, and everything to admin", () => {
    for (const p of permissions) {
      expect(Object.keys(PERMISSIONS[p]).length, p).toBeGreaterThan(0);
      expect(can(as("admin"), p), p).toBe("all");
    }
  });

  it("never gives customers more than their own rows", () => {
    for (const p of permissions) expect(can(as("customer"), p), p).not.toBe("all");
  });

  it("only grants roles that exist", () => {
    for (const p of permissions) {
      for (const r of Object.keys(PERMISSIONS[p])) expect(roles, `${p}: ${r}`).toContain(r);
    }
  });

  it("keeps cost and money data away from production floor roles (SEC-AZ-4)", () => {
    for (const r of ["prepress", "production", "finishing", "dispatch"] as const) {
      expect(can(as(r), "money.read"), r).toBeNull();
    }
    expect(can(as("customer"), "money.read")).toBe("own");
    expect(can(as("accounts"), "money.read")).toBe("all");
  });

  it("matches the plan's spot checks", () => {
    expect(can(as("prepress"), "preflight.override")).toBe("all");
    expect(can(as("sales"), "preflight.override")).toBeNull();
    expect(can(as("finishing"), "finishing.log")).toBe("all");
    expect(can(as("dispatch"), "finishing.log")).toBeNull();
    expect(can(as("accounts"), "payment.record")).toBe("all");
    expect(can(as("sales"), "payment.record")).toBeNull();
    expect(can(as("customer"), "quote.send")).toBeNull();
    expect(can(as("customer"), "proof.decide")).toBe("own");
    expect(can(as("production"), "user.manage")).toBeNull();
  });

  it("is deny-by-default for a user with no roles", () => {
    for (const p of permissions) expect(can(as(), p), p).toBeNull();
  });

  it("gives multi-role users the union, broadest scope winning", () => {
    expect(can(as("customer", "sales"), "quote.read")).toBe("all");
    expect(can(as("customer", "production"), "design.manage")).toBe("own");
    expect(can(as("finishing", "dispatch"), "dispatch.manage")).toBe("all");
  });

  it("treats every role except customer as staff", () => {
    expect(staffRoles).not.toContain("customer");
    expect(staffRoles).toHaveLength(roles.length - 1);
    expect(isStaff(as("customer"))).toBe(false);
    for (const r of staffRoles) expect(isStaff(as(r)), r).toBe(true);
  });
});

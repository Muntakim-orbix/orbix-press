import { describe, expect, it } from "vitest";
import { assertCan, assertVerified } from "@/server/auth/authorize";
import { AppError, conflict, notFound, validation } from "@/server/http/errors";

const thrown = (fn: () => unknown): AppError => {
  try {
    fn();
  } catch (error) {
    if (error instanceof AppError) return error;
    throw error;
  }
  throw new Error("expected an AppError");
};

describe("assertCan / assertVerified", () => {
  it("returns the granted scope so services can filter by it", () => {
    expect(assertCan({ roles: ["customer"] }, "quote.read")).toBe("own");
    expect(assertCan({ roles: ["sales"] }, "quote.read")).toBe("all");
  });

  it("refuses with 403 FORBIDDEN when no role grants the permission", () => {
    const error = thrown(() => assertCan({ roles: ["customer"] }, "payment.record"));
    expect([error.code, error.status]).toEqual(["FORBIDDEN", 403]);
  });

  it("requires a verified email for ordering and approvals (SEC-AU-4)", () => {
    expect(() => {
      assertVerified({ emailVerified: true });
    }).not.toThrow();
    const error = thrown(() => {
      assertVerified({ emailVerified: false });
    });
    expect([error.code, error.status]).toEqual(["EMAIL_NOT_VERIFIED", 403]);
  });
});

describe("error helpers map to the API envelope's status codes", () => {
  it.each([
    [notFound(), "NOT_FOUND", 404],
    [conflict("Version changed.", { version: 3 }), "CONFLICT", 409],
    [validation("Bad input.", { field: "qty" }), "VALIDATION", 400],
  ] as const)("%s", (error, code, status) => {
    expect([error.code, error.status]).toEqual([code, status]);
  });

  it("keeps details for the client", () => {
    expect(conflict("Version changed.", { version: 3 }).details).toEqual({ version: 3 });
  });
});

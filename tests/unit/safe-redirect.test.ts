import { describe, expect, it } from "vitest";
import { safeNextPath } from "@/lib/safe-redirect";

describe("safeNextPath (open-redirect guard)", () => {
  it("keeps same-site paths", () => {
    expect(safeNextPath("/")).toBe("/");
    expect(safeNextPath("/my-designs?x=1")).toBe("/my-designs?x=1");
    expect(safeNextPath(["/a", "/b"])).toBe("/a");
  });

  it("rejects anything that could leave the site", () => {
    for (const bad of ["https://evil.example", "//evil.example", "/\\evil.example", "javascript:alert(1)", "evil", "", "/\tx"]) {
      expect(safeNextPath(bad), bad).toBe("/");
    }
    expect(safeNextPath(undefined, "/home")).toBe("/home");
  });
});

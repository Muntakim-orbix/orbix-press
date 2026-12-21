import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { ROUTES } from "./route-table";

const API_ROOT = path.join(process.cwd(), "src/app/api/v1");
const METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE"] as const;

function routeFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) return routeFiles(full);
    return name === "route.ts" ? [full] : [];
  });
}

/** "src/app/api/v1/designs/[id]/route.ts" → "/api/v1/designs/[id]" */
const toPath = (file: string) =>
  "/" + path.relative(path.join(process.cwd(), "src/app"), path.dirname(file)).split(path.sep).join("/");

describe("route table completeness (SEC-AZ-1)", () => {
  const exported = routeFiles(API_ROOT).flatMap((file) => {
    const source = readFileSync(file, "utf8");
    return METHODS.filter((m) => new RegExp(`export\\s+(const|async function|function)\\s+${m}\\b`).test(source)).map(
      (method) => `${method} ${toPath(file)}`,
    );
  });
  const listed = ROUTES.map((r) => `${r.method} ${r.path}`);

  it("lists every exported /api/v1 handler", () => {
    expect(exported.filter((e) => !listed.includes(e))).toEqual([]);
  });

  it("lists no handler that doesn't exist", () => {
    expect(listed.filter((l) => !exported.includes(l))).toEqual([]);
  });

  it("wraps every handler in route(), so origin, validation and auth rules always apply", () => {
    for (const file of routeFiles(API_ROOT)) {
      expect(readFileSync(file, "utf8"), file).toMatch(/\broute\(\{/);
    }
  });
});

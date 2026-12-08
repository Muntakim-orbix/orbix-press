import type { Permission } from "@/server/auth/permissions";

/**
 * Every /api/v1 route and the permission it requires (SEC-AZ-1).
 * `route-table.test.ts` fails when a route file exports a method that is not listed
 * here, so no endpoint ships without an authorization decision and its tests.
 *
 * - permission: null  → any signed-in user (or public when auth is "optional")
 * - ownership: true   → customers reach only their own rows; foreign rows give 404
 */
export type RouteSpec = {
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  path: string;
  auth: "required" | "optional";
  permission: Permission | null;
  ownership?: boolean;
};

export const ROUTES: RouteSpec[] = [
  { method: "GET", path: "/api/v1/me", auth: "optional", permission: null },
];

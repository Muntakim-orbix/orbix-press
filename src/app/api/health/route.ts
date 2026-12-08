import { sql } from "drizzle-orm";
import { getDb } from "@/server/db";

export const dynamic = "force-dynamic";

/** Uptime probe: database reachability only. No secrets, no PII. */
export async function GET(): Promise<Response> {
  const version = process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? "dev";
  let db: "ok" | "error" = "ok";
  try {
    await (await getDb()).execute(sql`select 1`);
  } catch {
    db = "error";
  }
  return Response.json(
    { status: db === "ok" ? "ok" : "degraded", db, version },
    { status: db === "ok" ? 200 : 503, headers: { "Cache-Control": "no-store" } },
  );
}

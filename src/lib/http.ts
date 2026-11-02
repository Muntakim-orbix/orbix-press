import { NextRequest, NextResponse } from "next/server";

export function json(data: unknown, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

/** Next may normalize its internal URL to localhost. Compare the browser's
 * origin with the actual HTTP Host, preserving the request protocol and port. */
export function isSameOrigin(req: NextRequest) {
  const origin = req.headers.get("origin");
  if (!origin) return true;
  const host = req.headers.get("host");
  if (!host) return false;
  try {
    const expected = new URL(`${req.nextUrl.protocol}//${host}`).origin;
    return origin === expected;
  } catch {
    return false;
  }
}

/** Parses a same-origin JSON body. `max` is in characters; layered designs need more room. */
export async function body(req: NextRequest, max = 20000) {
  if (!isSameOrigin(req)) throw new Error("Forbidden");
  if (!req.headers.get("content-type")?.includes("application/json"))
    throw new Error("JSON required");
  if (Number(req.headers.get("content-length") ?? 0) > max)
    throw new Error("Request too large");
  const raw = await req.text();
  if (raw.length > max) throw new Error("Request too large");
  const value = JSON.parse(raw);
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw new Error("Invalid request");
  return value;
}
export function failure(error: unknown) {
  const message = error instanceof Error ? error.message : "Invalid request";
  const status = (error as { status?: unknown })?.status;
  return json(
    { error: message },
    typeof status === "number" ? status : message === "Forbidden" ? 403 : 400,
  );
}

import { NextRequest, NextResponse } from "next/server";
import { authenticate, db } from "@/lib/workspace";
import { json } from "@/lib/http";
export const runtime = "nodejs";

/** Serve an upload to its owner and to staff. Other clients get 404, so
 * asset IDs reveal nothing about other people's uploads. */
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const u = authenticate(req.cookies.get("press_session")?.value);
  if (!u) return json({ error: "Sign in required" }, 401);
  const { id } = await params;
  const asset = /^[a-f0-9]{24}$/.test(id) ? db.assets.get(id) : undefined;
  const visible = asset && (asset.ownerId === u.id || u.role !== "client");
  if (!asset || !visible) return json({ error: "Not found" }, 404);
  return new NextResponse(new Uint8Array(asset.bytes), {
    headers: {
      "Content-Type": asset.mime,
      "Content-Length": String(asset.bytes.length),
      "Cache-Control": "private, max-age=3600",
      "Content-Disposition": "inline",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
    },
  });
}

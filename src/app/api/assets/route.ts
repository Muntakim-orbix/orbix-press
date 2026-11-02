import { NextRequest } from "next/server";
import { randomBytes } from "node:crypto";
import { audit, authenticate, db, requireRole } from "@/lib/workspace";
import { failure, isSameOrigin, json } from "@/lib/http";
export const runtime = "nodejs";

const maxBytes = 6 * 1024 * 1024;
const perUser = 60;
const perCompany = 150 * 1024 * 1024;
/** Accept only raster formats, identified by their file signature rather than the declared type. */
function sniff(b: Buffer) {
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.length > 8 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (b.length > 12 && b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP") return "image/webp";
  return null;
}

/** Your own uploads, newest first. */
export async function GET(req: NextRequest) {
  const u = authenticate(req.cookies.get("press_session")?.value);
  if (!u) return json({ error: "Sign in required" }, 401);
  const mine = [...db.assets.values()]
    .filter((a) => a.ownerId === u.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((a) => ({ id: a.id, url: `/api/assets/${a.id}`, name: a.name, size: a.bytes.length, createdAt: a.createdAt }));
  return json({ assets: mine });
}

/** Upload one image as the raw request body (JPEG, PNG or WebP, up to 6 MB). */
export async function POST(req: NextRequest) {
  const u = authenticate(req.cookies.get("press_session")?.value);
  if (!u) return json({ error: "Sign in required" }, 401);
  try {
    if (!isSameOrigin(req)) throw new Error("Forbidden");
    requireRole(u, ["client", "designer", "admin"]);
    if (Number(req.headers.get("content-length") ?? 0) > maxBytes) return json({ error: "Images must be 6 MB or smaller" }, 413);
    const bytes = Buffer.from(await req.arrayBuffer());
    if (bytes.length > maxBytes) return json({ error: "Images must be 6 MB or smaller" }, 413);
    const mime = sniff(bytes);
    if (!mime) throw new Error("Upload a JPEG, PNG or WebP image");
    const all = [...db.assets.values()];
    if (all.filter((a) => a.ownerId === u.id).length >= perUser) throw new Error(`You can keep up to ${perUser} uploads`);
    if (all.reduce((s, a) => s + a.bytes.length, 0) + bytes.length > perCompany)
      throw new Error("Upload storage is full. Ask an administrator to free space.");
    const raw = req.headers.get("x-file-name") ?? "Upload";
    const name = decodeURIComponent(raw).replace(/[^\p{L}\p{N} ._()-]/gu, "").slice(0, 80) || "Upload";
    const id = randomBytes(12).toString("hex");
    db.assets.set(id, { id, ownerId: u.id, mime, bytes, name, createdAt: new Date().toISOString() });
    audit("Uploaded image " + name, u);
    return json({ id, url: `/api/assets/${id}`, name });
  } catch (e) {
    return failure(e);
  }
}

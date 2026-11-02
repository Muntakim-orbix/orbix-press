import { NextRequest } from "next/server";
import {
  audit,
  authenticate,
  db,
  digest,
  passwordValue,
  revokeSessions,
  setPassword,
  verify,
} from "@/lib/workspace";
import { body, failure, json, isSameOrigin } from "@/lib/http";
import { demoDisabled, profile, startSession } from "@/lib/session";
export const runtime = "nodejs";
export async function GET(req: NextRequest) {
  const u = authenticate(req.cookies.get("press_session")?.value);
  return u ? json(profile(u)) : json({ error: "Sign in required" }, 401);
}
export async function POST(req: NextRequest) {
  try {
    const b = await body(req);
    if (demoDisabled())
      return json(
        {
          error:
            "Demo accounts disabled. Configure identity before production use.",
        },
        503,
      );
    const email =
      typeof b.email === "string" ? b.email.toLowerCase().trim() : "";
    const key = email;
    const attempt = db.attempts.get(key);
    if (attempt && attempt.until > Date.now() && attempt.count >= 5)
      return json(
        { error: "Too many attempts. Try again in 15 minutes." },
        429,
      );
    if (db.attempts.size > 10000) db.attempts.clear();
    const u = db.users.find((x) => x.email === email && x.active);
    if (
      typeof b.password !== "string" ||
      b.password.length > 256 ||
      !u ||
      !verify(u, b.password)
    ) {
      db.attempts.set(key, {
        count: attempt && attempt.until > Date.now() ? attempt.count + 1 : 1,
        until: Date.now() + 900000,
      });
      return json({ error: "Email or password is incorrect" }, 401);
    }
    db.attempts.delete(key);
    return startSession(u, req.cookies.get("press_session")?.value);
  } catch (e) {
    return failure(e);
  }
}
/** Change your own password; every other session for the account is signed out. */
export async function PATCH(req: NextRequest) {
  const token = req.cookies.get("press_session")?.value;
  const u = authenticate(token);
  if (!u) return json({ error: "Sign in required" }, 401);
  try {
    const b = await body(req);
    if (
      typeof b.current !== "string" ||
      b.current.length > 256 ||
      !verify(u, b.current)
    )
      return json({ error: "Current password is incorrect" }, 400);
    const next = passwordValue(b.next);
    if (next === b.current)
      throw new Error("Choose a password you have not just used");
    setPassword(u, next);
    revokeSessions((x) => x.id === u.id);
    audit("Changed password", u);
    return startSession(u);
  } catch (e) {
    return failure(e);
  }
}
export async function DELETE(req: NextRequest) {
  if (!isSameOrigin(req)) return json({ error: "Forbidden" }, 403);
  const token = req.cookies.get("press_session")?.value;
  if (token) db.sessions.delete(digest(token));
  const res = json({ ok: true });
  res.cookies.set("press_session", "", { path: "/", maxAge: 0 });
  return res;
}

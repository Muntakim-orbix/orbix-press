import { NextRequest } from "next/server";
import { audit, db } from "@/lib/workspace";
import { body, failure, json } from "@/lib/http";
import { demoDisabled, startSession } from "@/lib/session";
export const runtime = "nodejs";

/** Demo role switcher. Only available while demo accounts are enabled, so a
 * production deployment with real identity never exposes it. Permissions are
 * still enforced per role on every API call. */
const unavailable = () =>
  json({ error: "Role switching is only available in the demo workspace." }, 404);

/** People you can view the workspace as: active accounts, names and roles only. */
export async function GET() {
  if (demoDisabled()) return unavailable();
  return json({
    accounts: db.users
      .filter((u) => u.active)
      .map((u) => ({ id: u.id, name: u.name, role: u.role })),
  });
}

/** Switch the session to another active account. */
export async function PUT(req: NextRequest) {
  if (demoDisabled()) return unavailable();
  try {
    const b = await body(req);
    const u = db.users.find((x) => x.id === b.userId && x.active);
    if (!u) throw new Error("Choose an active account");
    const res = startSession(u, req.cookies.get("press_session")?.value);
    audit(`Switched view to ${u.name}`, u);
    return res;
  } catch (e) {
    return failure(e);
  }
}

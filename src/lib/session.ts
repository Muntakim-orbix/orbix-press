import { randomBytes } from "node:crypto";
import { db, digest, publicUser, type User } from "@/lib/workspace";
import { json } from "@/lib/http";

export function profile(u: User) {
  return { user: publicUser(u) };
}
/** Issue a session cookie; shared by sign-in and password change. */
export function startSession(u: User, previous?: string) {
  if (previous) db.sessions.delete(digest(previous));
  const token = randomBytes(32).toString("hex");
  db.sessions.set(digest(token), {
    userId: u.id,
    expires: Date.now() + 8 * 3600000,
  });
  const res = json(profile(u));
  res.cookies.set("press_session", token, {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 28800,
  });
  return res;
}
export function demoDisabled() {
  return (
    process.env.NODE_ENV === "production" &&
    process.env.PRESS_ENABLE_DEMO !== "true"
  );
}

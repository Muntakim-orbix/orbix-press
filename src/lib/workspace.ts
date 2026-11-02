import { randomBytes, scryptSync, timingSafeEqual, createHash } from "node:crypto";
import { seedErp, type ErpRecords } from "@/lib/erp-seed";
import { fromLegacy, type Copy, type LayeredArtwork } from "@/lib/design-model";

export type Role = "client" | "designer" | "production" | "accounts" | "hr" | "admin";
export type User = {
  id: string;
  name: string;
  email: string;
  role: Role;
  salt: string;
  hash: string;
  active: boolean;
};
export type Artwork = LayeredArtwork;
/** An uploaded image, held in memory with the rest of the workspace. */
export type Asset = { id: string; ownerId: string; mime: string; bytes: Buffer; name: string; createdAt: string };
export type Job = { id: string; ownerId: string; customer: string; design: Artwork; quantity: number; total: number; stage: number; approved: boolean; paid: boolean; history: { label: string; at: string; actor: string }[]; machine?: string; materials?: { itemId: string; name: string; quantity: number; unit: string }[] };
export type Contact = { id: string; name: string; email: string; status: string; note: string };
export type AuditEntry = { action: string; actor: string; at: string };
/** Everything the print company owns. */
export type CompanyData = ErpRecords & { designs: Artwork[]; orders: Job[]; contacts: Contact[]; audit: AuditEntry[] };

export const stages = ["Submitted", "Prepress review", "Printing", "Finishing", "Quality check", "Dispatched", "Delivered"];
export const products: Record<string, { label: string; price: number; ratio: number }> = {
  card: { label: "Business cards", price: 0.45, ratio: 1.75 },
  brochure: { label: "Brochures", price: 1.8, ratio: 1.414 },
  banner: { label: "Banners", price: 85, ratio: 0.55 },
  calendar: { label: "Calendars", price: 12, ratio: 1.2 },
};

/** An error with an HTTP status; anything else is reported as 400. */
export class HttpError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

const demoPassword = "PressDemo!2026";
export function makeUser(name: string, email: string, role: Role, password = demoPassword): User {
  const salt = randomBytes(16).toString("hex");
  return { id: randomBytes(8).toString("hex"), name, email, role, salt, hash: scryptSync(password, salt, 64).toString("hex"), active: true };
}
export function setPassword(u: User, password: string) {
  u.salt = randomBytes(16).toString("hex");
  u.hash = scryptSync(password, u.salt, 64).toString("hex");
}
export function temporaryPassword() {
  return randomBytes(9).toString("base64url");
}

const at = (days: number) => new Date(Date.now() + days * 86400000).toISOString();
function legacy(owner: User, id: string, name: string, product: string, copy: Partial<Copy>): Artwork {
  return fromLegacy({ id, ownerId: owner.id, name, product, updatedAt: new Date().toISOString(), ...copy });
}
function job(id: string, owner: User, design: Artwork, quantity: number, stage: number, paid: boolean, days: number, reviewer: string, operator: string): Job {
  return {
    id, ownerId: owner.id, customer: owner.name, design: { ...design, ownerId: owner.id }, quantity,
    total: Math.round(products[design.product].price * quantity * 100) / 100,
    stage, approved: stage > 0, paid,
    history: [
      { label: "Order submitted", at: at(days), actor: owner.name },
      ...stages.slice(1, stage + 1).map((label, i) => ({ label: i === 0 ? "Artwork approved" : label, at: at(days + i + 1), actor: i === 0 ? reviewer : operator })),
    ],
  };
}

function init() {
  const users = [
    makeUser("Ahmad Faiz", "client@press.demo", "client"),
    makeUser("Mei Wong", "client2@press.demo", "client"),
    makeUser("Jason Tan", "designer@press.demo", "designer"),
    makeUser("Sara Lim", "production@press.demo", "production"),
    makeUser("Aisha Rahman", "accounts@press.demo", "accounts"),
    makeUser("Priya Nair", "hr@press.demo", "hr"),
    makeUser("Daniel Lee", "admin@press.demo", "admin"),
  ];
  const kopi = { title: "KOPI KITA", subtitle: "Good coffee. Great company.", color: "#d8c49c", background: "#183e35", backTitle: "Ahmad Faiz", backSubtitle: "Founder · hello@kopikita.my" };
  const artwork = legacy(users[0], "design-welcome", "Kopi Kita · Signature", "card", kopi);
  const orders = [
    job("PR-55E0B9", users[1], legacy(users[1], "design-seed-2", "Lumen Clinic · Patient guide", "brochure", { title: "CARE, CLEARLY.", subtitle: "Your visit, step by step.", background: "#f2e9dc", color: "#313629", backTitle: "Lumen Clinic", backSubtitle: "admin@lumenclinic.example" }), 1800, 3, false, -6, "Jason Tan", "Sara Lim"),
    job("PR-7A31C2", users[0], artwork, 4000, 6, true, -9, "Jason Tan", "Sara Lim"),
    job("PR-2C914D", users[0], legacy(users[0], "design-seed-3", "Kopi Kita · Roll-up", "banner", { ...kopi, title: "GOOD COFFEE.\nGREAT COMPANY.", subtitle: "Now open in Bangsar" }), 4, 0, false, -1, "Jason Tan", "Sara Lim"),
  ];
  const company: CompanyData = {
    ...seedErp(),
    designs: [artwork],
    orders,
    contacts: [
      { id: "crm-1", name: "Kopi Kita Roastery", email: "hello@kopikita.my", status: "Active", note: "Prefers matte finishing." },
      { id: "crm-2", name: "Lumen Clinic", email: "admin@lumenclinic.example", status: "Active", note: "Quarterly patient guides; needs proof sign-off from two doctors." },
    ],
    audit: [],
  };
  return {
    version: storeVersion,
    users,
    sessions: new Map<string, { userId: string; expires: number }>(),
    attempts: new Map<string, { count: number; until: number }>(),
    assets: new Map<string, Asset>(),
    company,
  };
}
/** Bump when the store shape changes so a hot-reloaded dev server does not keep stale records. */
const storeVersion = 5;
type Store = ReturnType<typeof init>;
const g = globalThis as unknown as { pressStore?: Store };
export const db = g.pressStore?.version === storeVersion ? g.pressStore : (g.pressStore = init());

export function digest(token: string) {
  return createHash("sha256").update(token).digest("hex");
}
export function verify(u: User, password: string) {
  return timingSafeEqual(Buffer.from(u.hash, "hex"), scryptSync(password, u.salt, 64));
}
export function audit(action: string, u: User) {
  const c = db.company;
  c.audit.unshift({ action, actor: u.name, at: new Date().toISOString() });
  c.audit = c.audit.slice(0, 300);
}
export function revokeSessions(predicate: (u: User) => boolean) {
  for (const [key, s] of db.sessions) {
    const u = db.users.find((x) => x.id === s.userId);
    if (!u || predicate(u)) db.sessions.delete(key);
  }
}
export function publicUser(u: User) {
  return { id: u.id, name: u.name, email: u.email, role: u.role, active: u.active };
}
/** Sessions end on expiry, logout or when the account is disabled. */
export function authenticate(token?: string) {
  if (!token) return;
  const s = db.sessions.get(digest(token));
  if (!s) return;
  if (s.expires < Date.now()) {
    db.sessions.delete(digest(token));
    return;
  }
  return db.users.find((x) => x.id === s.userId && x.active);
}
export function requireRole(u: User, roles: Role[]) {
  if (!roles.includes(u.role)) throw new HttpError("Forbidden", 403);
}
export function textValue(v: unknown, max = 200) {
  if (typeof v !== "string" || !v.trim() || v.length > max) throw new Error("Invalid text");
  return v.trim();
}
export function numberValue(v: unknown, min: number, max: number) {
  if (typeof v !== "number" || !Number.isInteger(v) || v < min || v > max) throw new Error("Invalid number");
  return v;
}
export function emailValue(v: unknown) {
  if (typeof v !== "string" || v.length > 150 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) throw new Error("Invalid email");
  return v.trim().toLowerCase();
}
export function passwordValue(v: unknown) {
  if (typeof v !== "string" || v.length < 10 || v.length > 256) throw new Error("Password must be 10–256 characters");
  return v;
}

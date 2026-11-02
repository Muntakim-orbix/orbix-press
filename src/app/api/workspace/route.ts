import { NextRequest } from "next/server";
import { randomBytes } from "node:crypto";
import {
  audit,
  authenticate,
  db,
  emailValue,
  makeUser,
  numberValue,
  products,
  publicUser,
  requireRole,
  revokeSessions,
  stages,
  temporaryPassword,
  textValue,
  type Role,
} from "@/lib/workspace";
import { allowed } from "@/lib/erp-model";
import { erpAction, erpView, startPrinting } from "@/lib/erp";
import { artworkValue } from "@/lib/design-validate";
import { body, failure, json } from "@/lib/http";
export const runtime = "nodejs";
const roles: Role[] = ["client", "designer", "production", "accounts", "hr", "admin"];
export async function GET(req: NextRequest) {
  const u = authenticate(req.cookies.get("press_session")?.value);
  if (!u) return json({ error: "Sign in required" }, 401);
  const t = db.company;
  const staffOrders = allowed(u.role, "orders");
  return json({
    designs: t.designs.filter((d) => d.ownerId === u.id),
    orders: t.orders
      .filter((o) => (u.role === "client" ? o.ownerId === u.id : staffOrders))
      .map((o) =>
        !["client", "admin", "accounts"].includes(u.role)
          ? { ...o, total: 0, paid: false }
          : o,
      ),
    contacts: allowed(u.role, "crm") ? t.contacts : [],
    users: u.role === "admin" ? db.users.map(publicUser) : [],
    audit: u.role === "admin" ? t.audit : [],
    ...erpView(u),
  });
}
export async function POST(req: NextRequest) {
  const u = authenticate(req.cookies.get("press_session")?.value);
  if (!u) return json({ error: "Sign in required" }, 401);
  try {
    // Layered designs with many pages need more room than other actions.
    const b = await body(req, 400000);
    const t = db.company;
    switch (b.action) {
      case "save": {
        requireRole(u, ["client", "designer", "admin"]);
        const d = artworkValue(b.design, u);
        if (b.design.id) {
          const existing = t.designs.find((x) => x.id === b.design.id);
          if (existing) {
            if (existing.ownerId !== u.id) throw new Error("Forbidden");
            d.id = existing.id;
            t.designs = t.designs.filter((x) => x.id !== d.id);
          }
        }
        t.designs.unshift(d);
        audit("Saved design " + d.name, u);
        return json({ design: d });
      }
      case "order": {
        requireRole(u, ["client"]);
        const design = t.designs.find(
          (d) => d.id === b.designId && d.ownerId === u.id,
        );
        if (!design) throw new Error("Design not found");
        const quantity = numberValue(b.quantity, 50, 10000);
        const total =
          Math.round(products[design.product].price * quantity * 100) / 100;
        const id = "PR-" + randomBytes(4).toString("hex").toUpperCase();
        t.orders.unshift({
          id,
          ownerId: u.id,
          customer: u.name,
          design: structuredClone(design),
          quantity,
          total,
          stage: 0,
          approved: false,
          paid: false,
          history: [
            { label: "Order submitted", at: new Date().toISOString(), actor: u.name },
          ],
        });
        audit("Created order " + id, u);
        return json({ id });
      }
      case "review":
      case "advance":
      case "pay": {
        const roles =
          b.action === "review"
            ? (["admin", "designer"] as const)
            : b.action === "advance"
              ? (["admin", "production"] as const)
              : (["admin", "accounts"] as const);
        requireRole(u, [...roles]);
        const order = t.orders.find((o) => o.id === b.id);
        if (!order) throw new Error("Order not found");
        let label = "";
        if (b.action === "review") {
          if (order.approved || order.stage > 1)
            throw new Error("Order already reviewed");
          order.approved = true;
          order.stage = 1;
          label = "Artwork approved";
        }
        if (b.action === "advance") {
          if (!order.approved) throw new Error("Artwork approval required");
          if (order.stage >= 6) throw new Error("Order already delivered");
          if (order.stage + 1 === 2) startPrinting(order, u);
          order.stage++;
          label = stages[order.stage];
        }
        if (b.action === "pay") {
          if (order.paid) throw new Error("Invoice already paid");
          order.paid = true;
          label = "Invoice payment recorded";
        }
        order.history.push({ label, at: new Date().toISOString(), actor: u.name });
        audit(label + " · " + order.id, u);
        break;
      }
      case "contact": {
        requireRole(u, ["admin", "designer", "production", "accounts"]);
        t.contacts.unshift({
          id: randomBytes(8).toString("hex"),
          name: textValue(b.name, 100),
          email: emailValue(b.email),
          status: "Lead",
          note: textValue(b.note, 500),
        });
        audit("CRM contact created", u);
        break;
      }
      case "user": {
        requireRole(u, ["admin"]);
        const target = db.users.find((x) => x.id === b.id);
        if (!target || target.id === u.id)
          throw new Error("Cannot change this user");
        if (typeof b.active !== "boolean") throw new Error("Invalid status");
        target.active = b.active;
        revokeSessions((x) => x.id === target.id);
        audit("User access updated · " + target.email, u);
        break;
      }
      case "user.create": {
        requireRole(u, ["admin"]);
        const email = emailValue(b.email);
        if (db.users.some((x) => x.email === email))
          throw new Error("An account with this email already exists");
        if (typeof b.role !== "string" || !roles.includes(b.role as Role))
          throw new Error("Invalid role");
        if (db.users.length >= 500) throw new Error("User limit reached");
        // A one-time password, returned once and never stored in plain text.
        const password = temporaryPassword();
        db.users.push(makeUser(textValue(b.name, 100), email, b.role as Role, password));
        audit(`Invited ${email} as ${b.role}`, u);
        return json({ ok: true, password });
      }
      default:
        if (!erpAction(b, u)) throw new Error("Unknown action");
    }
    return json({ ok: true });
  } catch (e) {
    return failure(e);
  }
}

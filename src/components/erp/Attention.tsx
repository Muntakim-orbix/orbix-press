"use client";
import { ArrowRight } from "lucide-react";
import { allowed, serviceDue } from "@/lib/erp-model";
import { isoMonth, isoToday, monthLabel, rm, Status, type ViewProps } from "./ui";

type Item = { tone: "warning" | "danger" | "neutral"; label: string; title: string; detail: string; view: string };

/** The few things each department should act on today, from data its role can read. */
export default function Attention({ data, role, onOpen }: Pick<ViewProps, "data" | "role"> & { onOpen: (view: string) => void }) {
  const today = isoToday();
  const items: Item[] = [];
  if (role === "designer" || role === "admin") {
    const waiting = data.orders.filter((o) => !o.approved);
    if (waiting.length) items.push({ tone: "warning", label: "Review", title: `${waiting.length} artwork ${waiting.length === 1 ? "proof" : "proofs"} to approve`, detail: waiting.map((o) => o.design.name).slice(0, 2).join(", "), view: "orders" });
  }
  if (allowed(role, "stockEdit")) {
    const ready = data.orders.filter((o) => o.approved && o.stage === 1);
    if (ready.length) items.push({ tone: "neutral", label: "Ready", title: `${ready.length} approved ${ready.length === 1 ? "job" : "jobs"} ready to print`, detail: "Materials are drawn from stock when printing starts", view: "orders" });
  }
  if (allowed(role, "inventory")) {
    const out = data.inventory.filter((i) => i.stock === 0);
    const low = data.inventory.filter((i) => i.stock > 0 && i.stock < i.reorder);
    if (out.length) items.push({ tone: "danger", label: "Out", title: `${out.length} ${out.length === 1 ? "item" : "items"} out of stock`, detail: out.map((i) => i.name).slice(0, 2).join(", "), view: "inventory" });
    if (low.length) items.push({ tone: "warning", label: "Low", title: `${low.length} ${low.length === 1 ? "item" : "items"} below reorder level`, detail: low.map((i) => i.name.split(" ·")[0]).slice(0, 3).join(", "), view: "purchasing" });
  }
  if (allowed(role, "purchasing")) {
    const late = data.purchaseOrders.filter((p) => p.status === "ordered" && p.expected < today);
    if (late.length) items.push({ tone: "danger", label: "Late", title: `${late.length} purchase ${late.length === 1 ? "order" : "orders"} overdue`, detail: late.map((p) => p.id).join(", "), view: "purchasing" });
  }
  if (allowed(role, "equipment")) {
    const down = data.machines.filter((m) => m.status === "down" || m.status === "maintenance");
    const due = data.machines.filter((m) => serviceDue(m).toISOString().slice(0, 10) <= today);
    if (down.length) items.push({ tone: "danger", label: "Down", title: `${down.length} ${down.length === 1 ? "machine" : "machines"} unavailable`, detail: down.map((m) => m.name).join(", "), view: "equipment" });
    if (due.length) items.push({ tone: "warning", label: "Service", title: `${due.length} ${due.length === 1 ? "machine" : "machines"} overdue for service`, detail: due.map((m) => m.name).join(", "), view: "equipment" });
  }
  if (allowed(role, "employees")) {
    const pending = data.leave.filter((l) => l.status === "pending");
    if (pending.length) items.push({ tone: "warning", label: "Leave", title: `${pending.length} leave ${pending.length === 1 ? "request" : "requests"} to review`, detail: "Annual leave is checked against each balance", view: "employees" });
  }
  if (allowed(role, "payroll")) {
    const month = isoMonth();
    const draft = data.payroll.find((r) => r.status === "draft");
    const approved = data.payroll.find((r) => r.status === "approved");
    if (allowed(role, "payrollApprove") && draft) items.push({ tone: "warning", label: "Payroll", title: `${monthLabel(draft.period)} payroll awaiting approval`, detail: `Prepared by ${draft.preparedBy}`, view: "payroll" });
    if (allowed(role, "payrollApprove") && approved) items.push({ tone: "warning", label: "Payroll", title: `${monthLabel(approved.period)} payroll ready to pay`, detail: "Approved, payment not recorded", view: "payroll" });
    if (allowed(role, "payrollPrepare") && !data.payroll.some((r) => r.period === month) && new Date().getDate() >= 15)
      items.push({ tone: "neutral", label: "Payroll", title: `Prepare ${monthLabel(month)} payroll`, detail: "Add overtime and bonuses before accounts approves", view: "payroll" });
  }
  if (allowed(role, "expenses")) {
    const bills = data.expenses.filter((e) => e.status === "pending");
    if (bills.length) items.push({ tone: "warning", label: "Bills", title: `${bills.length} unpaid ${bills.length === 1 ? "bill" : "bills"} · ${rm(bills.reduce((s, e) => s + e.amount, 0))}`, detail: bills.map((e) => e.payee).slice(0, 2).join(", "), view: "expenses" });
  }
  if (allowed(role, "billing")) {
    const unpaid = data.orders.filter((o) => !o.paid && o.stage >= 5);
    if (unpaid.length) items.push({ tone: "warning", label: "Invoices", title: `${unpaid.length} dispatched ${unpaid.length === 1 ? "order" : "orders"} not yet paid`, detail: rm(unpaid.reduce((s, o) => s + o.total, 0)) + " outstanding", view: "billing" });
  }
  return (
    <section className="panel attention-panel">
      <div className="section-heading">
        <h2>Needs attention</h2>
        <span className="muted">{items.length ? `${items.length} ${items.length === 1 ? "item" : "items"}` : "All clear"}</span>
      </div>
      {items.length ? (
        <ul className="attention-list">
          {items.map((i) => (
            <li key={i.title}>
              <button type="button" onClick={() => onOpen(i.view)}>
                <Status tone={i.tone}>{i.label}</Status>
                <span><strong>{i.title}</strong><small>{i.detail}</small></span>
                <ArrowRight size={16} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="muted">Nothing waiting on you. Good work.</p>
      )}
    </section>
  );
}

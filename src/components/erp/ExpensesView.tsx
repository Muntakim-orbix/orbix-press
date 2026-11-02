"use client";
import { useState } from "react";
import { Plus } from "lucide-react";
import { expenseCategories, paymentMethods, type ExpenseCategory } from "@/lib/erp-model";
import { Chips, dateLabel, plural, Empty, Heading, isoMonth, isoToday, Modal, monthLabel, num, rm, Stat, Status, text, type ViewProps } from "./ui";

const sourceLabel = { manual: "Manual", purchase: "Purchase order", payroll: "Payroll", maintenance: "Maintenance" } as const;

export default function ExpensesView({ data, busy, act, notify }: ViewProps) {
  const months = Array.from(new Set([isoMonth(), ...data.expenses.map((e) => e.date.slice(0, 7))])).sort().reverse();
  const [month, setMonth] = useState(months[0]);
  const [category, setCategory] = useState<ExpenseCategory | "All">("All");
  const [adding, setAdding] = useState(false);
  const inMonth = data.expenses.filter((e) => e.date.startsWith(month));
  const spent = inMonth.reduce((s, e) => s + e.amount, 0);
  const orders = data.orders.filter((o) => o.history[0]?.at.startsWith(month));
  const revenue = orders.reduce((s, o) => s + o.total, 0);
  const bills = data.expenses.filter((e) => e.status === "pending");
  const byCategory = expenseCategories
    .map((c) => ({ category: c, amount: inMonth.filter((e) => e.category === c).reduce((s, e) => s + e.amount, 0) }))
    .filter((c) => c.amount > 0)
    .sort((a, b) => b.amount - a.amount);
  const max = Math.max(1, ...byCategory.map((c) => c.amount));
  const rows = inMonth.filter((e) => category === "All" || e.category === category);
  return (
    <>
      <Heading
        eyebrow="ERP / EXPENSES"
        title="Know where every ringgit goes."
        description="Running costs, supplier bills, maintenance and payroll in one ledger, set against the month’s invoiced sales."
      >
        <label className="inline-label">
          <span className="sr-only">Month</span>
          <select value={month} onChange={(e) => setMonth(e.target.value)}>
            {months.map((m) => <option key={m} value={m}>{monthLabel(m)}</option>)}
          </select>
        </label>
        <button className="primary" onClick={() => setAdding(true)}><Plus size={16} />Record expense</button>
      </Heading>
      <div className="stats-grid four">
        <Stat label="INVOICED SALES" value={rm(revenue)} note={`${plural(orders.length, "order")} in ${monthLabel(month)}`} />
        <Stat label="EXPENSES" value={rm(spent)} note={plural(inMonth.length, "entry", "entries")} />
        <Stat label={revenue - spent >= 0 ? "OPERATING PROFIT" : "OPERATING LOSS"} value={rm(Math.abs(revenue - spent))} note="Sales less recorded expenses" />
        <Stat label="UNPAID BILLS" value={rm(bills.reduce((s, e) => s + e.amount, 0))} note={`${bills.length} awaiting payment, all months`} />
      </div>
      <div className="split">
        <section className="panel">
          <div className="section-heading"><h2>Spending by category</h2><span className="muted">{monthLabel(month)}</span></div>
          {byCategory.length ? (
            <ul className="bar-list">
              {byCategory.map((c) => (
                <li key={c.category}>
                  <button type="button" className="bar-row" aria-pressed={category === c.category} title={`${c.category}: ${rm(c.amount)} (${Math.round((c.amount / spent) * 100)}%)`} onClick={() => setCategory(category === c.category ? "All" : c.category)}>
                    <span className="bar-label">{c.category}</span>
                    <span className="bar-value">{rm(c.amount)}</span>
                    <span className="bar-track" aria-hidden="true"><span style={{ width: `${(c.amount / max) * 100}%` }} /></span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <Empty title="Nothing recorded this month." />
          )}
        </section>
        <section className="panel">
          <div className="section-heading"><h2>Bills to pay</h2><span className="muted">Oldest first</span></div>
          {bills.length ? (
            [...bills].sort((a, b) => a.date.localeCompare(b.date)).slice(0, 6).map((e) => (
              <div className="order-actions" key={e.id}>
                <span>
                  <strong>{e.payee}</strong> · {rm(e.amount)}
                  <small className="block muted">{e.description} · {dateLabel(e.date)}</small>
                </span>
                <button className="secondary" disabled={busy} onClick={async () => { if (await act({ action: "expense.pay", id: e.id })) notify(`Paid ${e.payee}`); }}>Mark paid</button>
              </div>
            ))
          ) : (
            <Empty title="No unpaid bills." />
          )}
        </section>
      </div>
      <Chips label="Filter by category" options={expenseCategories} value={category} onChange={setCategory} />
      <div className="panel table-wrap">
        <table>
          <thead><tr><th>Date</th><th>Payee</th><th>Category</th><th>Source</th><th className="num">Amount</th><th>Status</th><th><span className="sr-only">Actions</span></th></tr></thead>
          <tbody>
            {rows.map((e) => (
              <tr key={e.id}>
                <td>{dateLabel(e.date)}</td>
                <td><strong>{e.payee}</strong><small>{e.description}</small></td>
                <td>{e.category}</td>
                <td>{sourceLabel[e.source]}{e.reference && <small>{e.reference}</small>}</td>
                <td className="num">{rm(e.amount)}<small>{e.method}</small></td>
                <td>{e.status === "paid" ? <Status tone="good">Paid</Status> : <Status tone="warning">Unpaid</Status>}</td>
                <td className="row-actions">
                  {e.status === "pending" && (
                    <button className="text-button" disabled={busy} onClick={async () => { if (await act({ action: "expense.pay", id: e.id })) notify(`Paid ${e.payee}`); }}>Mark paid</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && <Empty title="No expenses here.">Pick another month or category.</Empty>}
      </div>
      {adding && (
        <Modal
          eyebrow="EXPENSE"
          title="Record an expense."
          onClose={() => setAdding(false)}
          wide
          onSubmit={async (f) => {
            const ok = await act({ action: "expense.create", date: text(f, "date"), category: text(f, "category"), payee: text(f, "payee"), description: text(f, "description"), amount: num(f, "amount"), method: text(f, "method"), status: text(f, "status"), reference: text(f, "reference") });
            if (ok) {
              setAdding(false);
              notify("Expense recorded");
            }
          }}
        >
          <div className="form-grid">
            <label>Date<input name="date" type="date" required defaultValue={isoToday()} /></label>
            <label>Amount (RM)<input name="amount" type="number" min={0.01} step={0.01} required data-autofocus /></label>
            <label>Category<select name="category" defaultValue="Utilities">{expenseCategories.map((c) => <option key={c}>{c}</option>)}</select></label>
            <label>Payee<input name="payee" required maxLength={100} /></label>
            <label className="span-2">Description<input name="description" required maxLength={200} /></label>
            <label>Payment method<select name="method">{paymentMethods.map((m) => <option key={m}>{m}</option>)}</select></label>
            <label>Status<select name="status" defaultValue="paid"><option value="paid">Paid</option><option value="pending">Unpaid bill</option></select></label>
            <label className="span-2">Reference<input name="reference" maxLength={40} placeholder="Invoice or receipt number" /></label>
          </div>
          <button className="primary wide" disabled={busy}>Save expense</button>
        </Modal>
      )}
    </>
  );
}

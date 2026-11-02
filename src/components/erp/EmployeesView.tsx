"use client";
import { useState } from "react";
import { Plus, Search } from "lucide-react";
import { departments, employeeStatuses, employmentTypes, leaveKinds, type Department, type Employee } from "@/lib/erp-model";
import { Chips, count, dateLabel, Empty, Heading, isoToday, Modal, num, rm, Stat, Status, text, type ViewProps } from "./ui";

const statusTone = { active: "good", "on leave": "warning", resigned: "neutral" } as const;

export default function EmployeesView({ data, busy, act, notify }: ViewProps) {
  const [department, setDepartment] = useState<Department | "All">("All");
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<Employee | "new" | null>(null);
  const [leaveFor, setLeaveFor] = useState<string | null>(null);
  const current = data.employees.filter((e) => e.status !== "resigned");
  const rows = data.employees.filter(
    (e) =>
      (department === "All" || e.department === department) &&
      (e.name + e.code + e.position + e.email).toLowerCase().includes(search.toLowerCase()),
  );
  const pending = data.leave.filter((l) => l.status === "pending");
  const today = isoToday();
  const away = data.leave.filter((l) => l.status === "approved" && l.from <= today && l.to >= today);
  const name = (id: string) => data.employees.find((e) => e.id === id)?.name ?? "—";
  return (
    <>
      <Heading
        eyebrow="HR / PEOPLE"
        title="The team behind every print."
        description="Employee records, departments and leave. Salary details are visible only to HR, accounts and administrators."
      >
        <button className="secondary" onClick={() => setLeaveFor("")}>Record leave</button>
        <button className="primary" onClick={() => setEditing("new")}><Plus size={16} />Add employee</button>
      </Heading>
      <div className="stats-grid four">
        <Stat label="HEADCOUNT" value={count(current.length)} note={`${current.filter((e) => e.type === "Full-time").length} full-time`} />
        <Stat label="MONTHLY BASE PAY" value={rm(current.reduce((s, e) => s + e.baseSalary + e.allowance, 0))} note="Salaries and fixed allowances" />
        <Stat label="AWAY TODAY" value={count(away.length)} note={away.map((l) => name(l.employeeId).split(" ")[0]).join(", ") || "Everyone is in"} />
        <Stat label="LEAVE TO REVIEW" value={count(pending.length)} note={pending.length ? "Awaiting a decision" : "All caught up"} />
      </div>
      {pending.length > 0 && (
        <section className="panel attention-panel">
          <div className="section-heading"><h2>Leave requests</h2></div>
          {pending.map((l) => {
            const e = data.employees.find((x) => x.id === l.employeeId);
            return (
              <div className="order-actions" key={l.id}>
                <span>
                  <strong>{e?.name}</strong> · {l.kind} leave · {dateLabel(l.from)}{l.to !== l.from && ` – ${dateLabel(l.to)}`} · {l.days} {l.days === 1 ? "day" : "days"}
                  {l.kind === "Annual" && e && ` · ${e.annualLeave} days left`}
                  <small className="block muted">{l.reason}</small>
                </span>
                <button className="secondary" disabled={busy} onClick={async () => { if (await act({ action: "leave.decide", id: l.id, approve: false })) notify("Leave rejected"); }}>Reject</button>
                <button className="primary" disabled={busy} onClick={async () => { if (await act({ action: "leave.decide", id: l.id, approve: true })) notify("Leave approved"); }}>Approve</button>
              </div>
            );
          })}
        </section>
      )}
      <div className="erp-toolbar">
        <div className="search-field">
          <Search size={17} />
          <input aria-label="Search employees" placeholder="Search name, ID or position…" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
      </div>
      <Chips label="Filter by department" options={departments} value={department} onChange={setDepartment} />
      <div className="panel table-wrap">
        <table>
          <thead>
            <tr><th>Employee</th><th>Department</th><th>Type</th><th>Joined</th><th className="num">Monthly pay</th><th className="num">Annual leave</th><th>Status</th><th><span className="sr-only">Actions</span></th></tr>
          </thead>
          <tbody>
            {rows.map((e) => (
              <tr key={e.id}>
                <td><strong>{e.name}</strong><small>{e.code} · {e.position}</small></td>
                <td>{e.department}</td>
                <td>{e.type}</td>
                <td>{dateLabel(e.joined)}</td>
                <td className="num">{rm(e.baseSalary)}{e.allowance > 0 && <small>+ {rm(e.allowance)} allowance</small>}</td>
                <td className="num">{e.annualLeave} days</td>
                <td><Status tone={statusTone[e.status]}>{e.status}</Status></td>
                <td className="row-actions">
                  <button className="text-button" onClick={() => setEditing(e)}>Edit</button>
                  <button className="text-button" onClick={() => setLeaveFor(e.id)}>Leave</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && <Empty title="No employees match." />}
      </div>
      <div className="section-heading"><h2>Leave history</h2></div>
      <div className="panel table-wrap">
        <table>
          <thead><tr><th>Employee</th><th>Type</th><th>Dates</th><th className="num">Days</th><th>Reason</th><th>Status</th></tr></thead>
          <tbody>
            {data.leave.filter((l) => l.status !== "pending").map((l) => (
              <tr key={l.id}>
                <td>{name(l.employeeId)}</td>
                <td>{l.kind}</td>
                <td>{dateLabel(l.from)}{l.to !== l.from && ` – ${dateLabel(l.to)}`}</td>
                <td className="num">{l.days}</td>
                <td className="wrap">{l.reason}</td>
                <td><Status tone={l.status === "approved" ? "good" : "neutral"}>{l.status}</Status>{l.decidedBy && <small>{l.decidedBy}</small>}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!data.leave.some((l) => l.status !== "pending") && <Empty title="No decided leave yet." />}
      </div>
      {editing && (
        <Modal
          eyebrow="EMPLOYEE RECORD"
          title={editing === "new" ? "Welcome someone new." : editing.name}
          onClose={() => setEditing(null)}
          wide
          onSubmit={async (f) => {
            const ok = await act({
              action: "employee.save",
              employee: {
                id: editing === "new" ? undefined : editing.id,
                name: text(f, "name"), email: text(f, "email"), phone: text(f, "phone"),
                department: text(f, "department"), position: text(f, "position"), type: text(f, "type"),
                joined: text(f, "joined"), baseSalary: num(f, "baseSalary"), allowance: num(f, "allowance"),
                status: text(f, "status"), annualLeave: num(f, "annualLeave"),
              },
            });
            if (ok) {
              setEditing(null);
              notify("Employee record saved");
            }
          }}
        >
          {(() => {
            const e = editing === "new" ? undefined : editing;
            return (
              <div className="form-grid">
                <label className="span-2">Full name<input name="name" required maxLength={100} defaultValue={e?.name} /></label>
                <label>Work email<input name="email" type="email" required maxLength={150} defaultValue={e?.email} /></label>
                <label>Phone<input name="phone" required maxLength={30} defaultValue={e?.phone} /></label>
                <label>Department
                  <select name="department" defaultValue={e?.department}>{departments.map((d) => <option key={d}>{d}</option>)}</select>
                </label>
                <label>Position<input name="position" required maxLength={80} defaultValue={e?.position} /></label>
                <label>Employment type
                  <select name="type" defaultValue={e?.type}>{employmentTypes.map((t) => <option key={t}>{t}</option>)}</select>
                </label>
                <label>Joined<input name="joined" type="date" required defaultValue={e?.joined ?? isoToday()} /></label>
                <label>Base salary (RM / month)<input name="baseSalary" type="number" min={0} step={0.01} required defaultValue={e?.baseSalary ?? 1700} /></label>
                <label>Fixed allowance (RM)<input name="allowance" type="number" min={0} step={0.01} required defaultValue={e?.allowance ?? 0} /></label>
                <label>Status
                  <select name="status" defaultValue={e?.status ?? "active"}>{employeeStatuses.map((s) => <option key={s} value={s}>{s[0].toUpperCase() + s.slice(1)}</option>)}</select>
                </label>
                <label>Annual leave balance (days)<input name="annualLeave" type="number" min={0} max={60} step={1} required defaultValue={e?.annualLeave ?? 14} /></label>
              </div>
            );
          })()}
          <button className="primary wide" disabled={busy}>Save employee</button>
        </Modal>
      )}
      {leaveFor !== null && (
        <Modal
          eyebrow="LEAVE"
          title="Record leave."
          onClose={() => setLeaveFor(null)}
          onSubmit={async (f) => {
            if (await act({ action: "leave.request", employeeId: text(f, "employeeId"), kind: text(f, "kind"), from: text(f, "from"), to: text(f, "to"), reason: text(f, "reason") })) {
              setLeaveFor(null);
              notify("Leave request recorded for review");
            }
          }}
        >
          <div className="form-grid">
            <label className="span-2">Employee
              <select name="employeeId" defaultValue={leaveFor || current[0]?.id}>{current.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}</select>
            </label>
            <label className="span-2">Leave type
              <select name="kind">{leaveKinds.map((k) => <option key={k}>{k}</option>)}</select>
            </label>
            <label>From<input name="from" type="date" required defaultValue={isoToday()} /></label>
            <label>To<input name="to" type="date" required defaultValue={isoToday()} /></label>
            <label className="span-2">Reason<input name="reason" required maxLength={200} /></label>
          </div>
          <p className="muted small-text">Days are counted Monday to Saturday. Approving annual leave deducts it from the balance; approved unpaid leave is deducted in that month’s payroll.</p>
          <button className="primary wide" disabled={busy}>Submit for approval</button>
        </Modal>
      )}
    </>
  );
}

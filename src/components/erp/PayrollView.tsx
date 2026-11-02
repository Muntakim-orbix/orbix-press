"use client";
import { useState } from "react";
import { allowed, payrollTotals, type PayrollLine } from "@/lib/erp-model";
import { dateLabel, Empty, Heading, isoMonth, Modal, monthLabel, num, rm, Stat, Status, type ViewProps } from "./ui";

const statusTone = { draft: "warning", approved: "neutral", paid: "good" } as const;

export default function PayrollView({ data, role, busy, act, notify }: ViewProps) {
  const [selected, setSelected] = useState(data.payroll[0]?.id ?? "");
  const [line, setLine] = useState<PayrollLine | null>(null);
  const [period, setPeriod] = useState(isoMonth());
  const prepare = allowed(role, "payrollPrepare");
  const approve = allowed(role, "payrollApprove");
  const run = data.payroll.find((r) => r.id === selected) ?? data.payroll[0];
  const totals = run ? payrollTotals(run.lines) : null;
  const sum = (key: keyof PayrollLine) => run?.lines.reduce((s, l) => s + (l[key] as number), 0) ?? 0;
  return (
    <>
      <Heading
        eyebrow="HR / PAYROLL"
        title="Everyone paid, on time."
        description="HR prepares each month’s payroll; a different person in accounts approves and pays it. Paid payroll posts salary and employer contribution expenses."
      >
        {prepare && (
          <form
            className="inline-form"
            onSubmit={async (e) => {
              e.preventDefault();
              if (await act({ action: "payroll.create", period })) {
                setSelected("PAY-" + period);
                notify(`Draft payroll prepared for ${monthLabel(period)}`);
              }
            }}
          >
            <input type="month" aria-label="Payroll month" required value={period} onChange={(e) => setPeriod(e.target.value)} />
            <button className="primary" disabled={busy}>Prepare payroll</button>
          </form>
        )}
      </Heading>
      {data.payroll.length > 0 && (
        <div className="chip-row" role="group" aria-label="Payroll month">
          {data.payroll.map((r) => (
            <button type="button" key={r.id} className="chip" aria-pressed={r.id === run?.id} onClick={() => setSelected(r.id)}>
              {monthLabel(r.period)} · {r.status}
            </button>
          ))}
        </div>
      )}
      {!run || !totals ? (
        <div className="panel"><Empty title="No payroll yet.">Prepare the first month to calculate pay and contributions.</Empty></div>
      ) : (
        <>
          <div className="stats-grid four">
            <Stat label="GROSS PAY" value={rm(totals.gross)} note={`${run.lines.length} employees`} />
            <Stat label="NET TO BANK" value={rm(totals.net)} note="After employee deductions" />
            <Stat label="EMPLOYER CONTRIBUTIONS" value={rm(totals.employer)} note="EPF, SOCSO and EIS" />
            <Stat label="TOTAL COST" value={rm(totals.cost)} note={monthLabel(run.period)} />
          </div>
          <section className="panel run-bar">
            <div>
              <Status tone={statusTone[run.status]}>{run.status}</Status>
              <p className="muted small-text">
                Prepared by {run.preparedBy}
                {run.approvedBy && ` · approved by ${run.approvedBy}`}
                {run.paidAt && ` · paid ${dateLabel(run.paidAt)}`}
              </p>
            </div>
            <div className="row-actions">
              {prepare && run.status === "draft" && (
                <button className="text-button" disabled={busy} onClick={async () => {
                  if (confirm(`Discard the draft payroll for ${monthLabel(run.period)}?`) && (await act({ action: "payroll.discard", id: run.id }))) notify("Draft payroll discarded");
                }}>Discard draft</button>
              )}
              {approve && run.status === "draft" && (
                <button className="primary" disabled={busy} onClick={async () => { if (await act({ action: "payroll.approve", id: run.id })) notify("Payroll approved"); }}>Approve payroll</button>
              )}
              {approve && run.status === "approved" && (
                <button className="primary" disabled={busy} onClick={async () => {
                  if (confirm(`Record ${rm(totals.net)} paid to ${run.lines.length} employees?`) && (await act({ action: "payroll.pay", id: run.id }))) notify("Payroll paid and posted to expenses");
                }}>Record payment</button>
              )}
            </div>
          </section>
          <div className="panel table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Employee</th>
                  <th className="num">Base + allowance</th>
                  <th className="num">Overtime</th>
                  <th className="num">Gross</th>
                  <th className="num">EPF · SOCSO · EIS</th>
                  <th className="num">PCB & other</th>
                  <th className="num">Net pay</th>
                  <th><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {run.lines.map((l) => (
                  <tr key={l.employeeId}>
                    <td><strong>{l.name}</strong><small>{l.department}</small></td>
                    <td className="num">{rm(l.base + l.allowance)}{l.unpaidDays > 0 && <small>− {rm(l.unpaidDeduction)} unpaid leave</small>}</td>
                    <td className="num">{l.overtimeHours ? rm(l.overtimePay) : "—"}{l.overtimeHours > 0 && <small>{l.overtimeHours} h</small>}</td>
                    <td className="num">{rm(l.gross)}{l.bonus > 0 && <small>incl. {rm(l.bonus)} bonus</small>}</td>
                    <td className="num">{rm(l.epfEmployee + l.socsoEmployee + l.eisEmployee)}</td>
                    <td className="num">{l.otherDeduction ? rm(l.otherDeduction) : "—"}</td>
                    <td className="num"><strong>{rm(l.net)}</strong></td>
                    <td className="row-actions">
                      <button className="text-button" onClick={() => setLine(l)}>{prepare && run.status === "draft" ? "Adjust" : "Payslip"}</button>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td><strong>Total</strong></td>
                  <td className="num">{rm(sum("base") + sum("allowance") - sum("unpaidDeduction"))}</td>
                  <td className="num">{rm(sum("overtimePay"))}</td>
                  <td className="num">{rm(totals.gross)}</td>
                  <td className="num">{rm(sum("epfEmployee") + sum("socsoEmployee") + sum("eisEmployee"))}</td>
                  <td className="num">{rm(sum("otherDeduction"))}</td>
                  <td className="num"><strong>{rm(totals.net)}</strong></td>
                  <td />
                </tr>
              </tfoot>
            </table>
          </div>
          <p className="muted small-text footnote">
            Statutory figures are estimates: EPF 11% employee and 13% employer (12% above RM 5,000), excluding overtime; SOCSO 0.5% and 1.75%, EIS 0.2% each, on wages up to RM 6,000. Overtime is paid at 1.5× the hourly rate (base ÷ 26 ÷ 8). Check against current KWSP and PERKESO tables and enter PCB tax per employee before paying real staff.
          </p>
        </>
      )}
      {line && run && (
        <Modal
          eyebrow={`PAYSLIP · ${monthLabel(run.period).toUpperCase()}`}
          title={line.name}
          onClose={() => setLine(null)}
          onSubmit={async (f) => {
            if (!(prepare && run.status === "draft")) return setLine(null);
            if (await act({ action: "payroll.line", id: run.id, employeeId: line.employeeId, overtimeHours: num(f, "overtimeHours"), bonus: num(f, "bonus"), otherDeduction: num(f, "otherDeduction") })) {
              setLine(null);
              notify("Payroll line updated");
            }
          }}
        >
          {prepare && run.status === "draft" && (
            <div className="form-grid three">
              <label>Overtime hours<input name="overtimeHours" type="number" min={0} max={104} step={0.5} required defaultValue={line.overtimeHours} data-autofocus /></label>
              <label>Bonus / commission<input name="bonus" type="number" min={0} step={0.01} required defaultValue={line.bonus} /></label>
              <label>PCB & other<input name="otherDeduction" type="number" min={0} step={0.01} required defaultValue={line.otherDeduction} /></label>
            </div>
          )}
          <dl className="payslip">
            <div><dt>Base salary</dt><dd>{rm(line.base)}</dd></div>
            <div><dt>Fixed allowance</dt><dd>{rm(line.allowance)}</dd></div>
            <div><dt>Overtime ({line.overtimeHours} h)</dt><dd>{rm(line.overtimePay)}</dd></div>
            <div><dt>Bonus / commission</dt><dd>{rm(line.bonus)}</dd></div>
            {line.unpaidDays > 0 && <div><dt>Unpaid leave ({line.unpaidDays} days)</dt><dd>− {rm(line.unpaidDeduction)}</dd></div>}
            <div className="total"><dt>Gross pay</dt><dd>{rm(line.gross)}</dd></div>
            <div><dt>EPF (employee)</dt><dd>− {rm(line.epfEmployee)}</dd></div>
            <div><dt>SOCSO (employee)</dt><dd>− {rm(line.socsoEmployee)}</dd></div>
            <div><dt>EIS (employee)</dt><dd>− {rm(line.eisEmployee)}</dd></div>
            <div><dt>PCB & other</dt><dd>− {rm(line.otherDeduction)}</dd></div>
            <div className="total"><dt>Net pay</dt><dd>{rm(line.net)}</dd></div>
            <div className="muted"><dt>Employer EPF · SOCSO · EIS</dt><dd>{rm(line.epfEmployer)} · {rm(line.socsoEmployer)} · {rm(line.eisEmployer)}</dd></div>
          </dl>
          <button className="primary wide" disabled={busy}>{prepare && run.status === "draft" ? "Save and recalculate" : "Done"}</button>
        </Modal>
      )}
    </>
  );
}

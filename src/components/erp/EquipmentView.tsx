"use client";
import { useState } from "react";
import { Wrench } from "lucide-react";
import { machineStatuses, serviceDue, type Machine } from "@/lib/erp-model";
import { count, dateLabel, Empty, Heading, isoToday, Modal, num, rm, Stat, Status, text, type ViewProps } from "./ui";

const statusTone = { running: "good", idle: "neutral", maintenance: "warning", down: "danger" } as const;
const daysUntil = (d: Date) => Math.round((d.getTime() - new Date(isoToday()).getTime()) / 86400000);

export default function EquipmentView({ data, busy, act, notify }: ViewProps) {
  const [logging, setLogging] = useState<Machine | null>(null);
  const due = data.machines.filter((m) => daysUntil(serviceDue(m)) <= 14);
  const machineName = (id: string) => data.machines.find((m) => m.id === id)?.name ?? id;
  const spend = data.maintenance.reduce((s, l) => s + l.cost, 0);
  return (
    <>
      <Heading
        eyebrow="ERP / EQUIPMENT"
        title="Keep the presses rolling."
        description="Machine status, impression counts and service intervals. Jobs cannot start printing on a press that is down or under maintenance."
      />
      <div className="stats-grid four">
        <Stat label="RUNNING" value={count(data.machines.filter((m) => m.status === "running").length)} note={`of ${data.machines.length} machines`} />
        <Stat label="UNAVAILABLE" value={count(data.machines.filter((m) => m.status === "down" || m.status === "maintenance").length)} note="Down or in maintenance" />
        <Stat label="SERVICE DUE" value={count(due.length)} note="Within the next 14 days" />
        <Stat label="MAINTENANCE LOGGED" value={rm(spend)} note={`${data.maintenance.length} records`} />
      </div>
      <div className="machine-grid">
        {data.machines.map((m) => {
          const days = daysUntil(serviceDue(m));
          return (
            <article className="panel machine-card" key={m.id}>
              <div className="machine-head">
                <div>
                  <h3>{m.name}</h3>
                  <p className="muted">{m.kind} · {m.location}</p>
                </div>
                <Status tone={statusTone[m.status]}>{m.status}</Status>
              </div>
              <dl className="facts">
                <div><dt>Impressions</dt><dd>{m.impressions ? count(m.impressions) : "—"}</dd></div>
                <div><dt>Last service</dt><dd>{dateLabel(m.lastService)}</dd></div>
                <div>
                  <dt>Next service</dt>
                  <dd>
                    {days < 0 ? <Status tone="danger">{-days} days overdue</Status> : days <= 14 ? <Status tone="warning">In {days} days</Status> : `In ${days} days`}
                  </dd>
                </div>
              </dl>
              <div className="machine-actions">
                <label>Status
                  <select value={m.status} disabled={busy} onChange={async (e) => {
                    if (await act({ action: "machine.status", id: m.id, status: e.target.value })) notify(`${m.name} marked ${e.target.value}`);
                  }}>
                    {machineStatuses.map((s) => <option key={s} value={s}>{s[0].toUpperCase() + s.slice(1)}</option>)}
                  </select>
                </label>
                <button className="secondary" onClick={() => setLogging(m)}><Wrench size={15} />Log maintenance</button>
              </div>
            </article>
          );
        })}
      </div>
      <div className="section-heading">
        <h2>Maintenance history</h2>
        <span className="muted">Costs post to expenses as unpaid bills</span>
      </div>
      <div className="panel table-wrap">
        <table>
          <thead><tr><th>Date</th><th>Machine</th><th>Type</th><th>Work done</th><th className="num">Cost</th></tr></thead>
          <tbody>
            {data.maintenance.map((l) => (
              <tr key={l.id}>
                <td>{dateLabel(l.date)}<small>{l.actor}</small></td>
                <td>{machineName(l.machineId)}</td>
                <td><span className="badge neutral">{l.kind}</span></td>
                <td className="wrap">{l.description}</td>
                <td className="num">{l.cost ? rm(l.cost) : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!data.maintenance.length && <Empty title="No maintenance recorded." />}
      </div>
      {logging && (
        <Modal
          eyebrow="MAINTENANCE"
          title={logging.name}
          onClose={() => setLogging(null)}
          onSubmit={async (f) => {
            const ok = await act({ action: "machine.log", id: logging.id, kind: text(f, "kind"), date: text(f, "date"), description: text(f, "description"), cost: num(f, "cost"), returnToService: f.get("ready") === "on" });
            if (ok) {
              setLogging(null);
              notify("Maintenance logged");
            }
          }}
        >
          <div className="form-grid">
            <label>Type
              <select name="kind" defaultValue="service"><option value="service">Scheduled service</option><option value="repair">Repair</option></select>
            </label>
            <label>Date<input name="date" type="date" required max={isoToday()} defaultValue={isoToday()} /></label>
            <label className="span-2">Work done<textarea name="description" required maxLength={200} data-autofocus /></label>
            <label className="span-2">Cost (RM)<input name="cost" type="number" min={0} step={0.01} required defaultValue={0} /></label>
          </div>
          {(logging.status === "down" || logging.status === "maintenance") && (
            <label className="check-label"><input type="checkbox" name="ready" defaultChecked />Machine is ready to return to service</label>
          )}
          <button className="primary wide" disabled={busy}>Save record</button>
        </Modal>
      )}
    </>
  );
}

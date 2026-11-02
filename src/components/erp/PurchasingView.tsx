"use client";
import { useState } from "react";
import { Minus, Plus } from "lucide-react";
import { allowed, type Supplier } from "@/lib/erp-model";
import { count, dateLabel, Empty, Heading, isoToday, Modal, num, rm, Stat, Status, text, type ViewProps } from "./ui";

type Line = { key: number; itemId: string; quantity: number; unitCost: number };

export default function PurchasingView({ data, role, busy, act, notify }: ViewProps) {
  const [dialog, setDialog] = useState<"po" | { supplier?: Supplier } | null>(null);
  const edit = allowed(role, "stockEdit");
  const open = data.purchaseOrders.filter((p) => p.status === "ordered");
  const low = data.inventory.filter((i) => i.stock < i.reorder);
  const supplier = (id: string) => data.suppliers.find((s) => s.id === id);
  const item = (id: string) => data.inventory.find((i) => i.id === id);
  return (
    <>
      <Heading
        eyebrow="ERP / PURCHASING"
        title="Stock in, on time."
        description="Raise purchase orders with your suppliers. Receiving an order adds stock at weighted average cost and sends the supplier bill to accounts."
      >
        {edit && (
          <>
            <button className="secondary" onClick={() => setDialog({})}>Add supplier</button>
            <button className="primary" onClick={() => setDialog("po")}><Plus size={16} />New purchase order</button>
          </>
        )}
      </Heading>
      <div className="stats-grid">
        <Stat label="OPEN ORDERS" value={count(open.length)} note={open.length ? "Awaiting delivery" : "Nothing outstanding"} />
        <Stat label="ON ORDER" value={rm(open.reduce((s, p) => s + p.total, 0))} note="Committed spend" />
        <Stat label="ITEMS TO REORDER" value={count(low.length)} note={low.slice(0, 2).map((i) => i.name.split(" ·")[0]).join(", ") || "All levels healthy"} />
      </div>
      <div className="panel table-wrap">
        <table>
          <thead>
            <tr>
              <th>Order</th>
              <th>Supplier</th>
              <th>Lines</th>
              <th>Expected</th>
              <th className="num">Total</th>
              <th>Status</th>
              {edit && <th><span className="sr-only">Actions</span></th>}
            </tr>
          </thead>
          <tbody>
            {data.purchaseOrders.map((p) => {
              const late = p.status === "ordered" && p.expected < isoToday();
              return (
                <tr key={p.id}>
                  <td><strong>{p.id}</strong><small>{dateLabel(p.createdAt)} · {p.createdBy}</small></td>
                  <td>{supplier(p.supplierId)?.name ?? "—"}</td>
                  <td className="wrap">
                    {p.lines.map((l) => (
                      <small key={l.itemId}>{count(l.quantity)} × {item(l.itemId)?.name ?? l.itemId}</small>
                    ))}
                  </td>
                  <td>{dateLabel(p.expected)}</td>
                  <td className="num">{rm(p.total)}</td>
                  <td>
                    {p.status === "received" ? (
                      <Status tone="good">Received</Status>
                    ) : p.status === "cancelled" ? (
                      <Status tone="neutral">Cancelled</Status>
                    ) : late ? (
                      <Status tone="danger">Overdue</Status>
                    ) : (
                      <Status tone="warning">Ordered</Status>
                    )}
                  </td>
                  {edit && (
                    <td className="row-actions">
                      {p.status === "ordered" && (
                        <>
                          <button className="primary" disabled={busy} onClick={async () => {
                            if (await act({ action: "po.receive", id: p.id })) notify(p.id + " received into stock");
                          }}>Receive</button>
                          <button className="text-button" disabled={busy} onClick={async () => {
                            if (confirm(`Cancel ${p.id}?`) && (await act({ action: "po.cancel", id: p.id }))) notify(p.id + " cancelled");
                          }}>Cancel</button>
                        </>
                      )}
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
        {!data.purchaseOrders.length && <Empty title="No purchase orders yet." />}
      </div>
      <div className="section-heading">
        <h2>Suppliers</h2>
        <span className="muted">{data.suppliers.length} active</span>
      </div>
      <div className="contact-grid">
        {data.suppliers.map((s) => (
          <article className="panel contact-card" key={s.id}>
            <span className="contact-avatar">{s.name[0]}</span>
            <span className="badge">{s.terms ? `${s.terms}-day terms` : "Cash"}</span>
            <h3>{s.name}</h3>
            <p className="muted">{s.contact} · {s.phone}</p>
            <p className="muted">{s.email}</p>
            <div className="field-divider" />
            <small>SUPPLIES</small>
            <p>{s.supplies}</p>
            {edit && <button className="text-button" onClick={() => setDialog({ supplier: s })}>Edit supplier</button>}
          </article>
        ))}
      </div>
      {dialog === "po" && (
        <PurchaseDialog data={data} busy={busy} onClose={() => setDialog(null)} onSave={async (payload) => {
          if (await act({ action: "po.create", ...payload })) {
            setDialog(null);
            notify("Purchase order raised");
          }
        }} />
      )}
      {dialog && dialog !== "po" && (
        <Modal
          eyebrow="SUPPLIER"
          title={dialog.supplier ? "Edit supplier." : "Add a supplier."}
          onClose={() => setDialog(null)}
          wide
          onSubmit={async (f) => {
            const ok = await act({
              action: "supplier.save",
              supplier: { id: dialog.supplier?.id, name: text(f, "name"), contact: text(f, "contact"), email: text(f, "email"), phone: text(f, "phone"), supplies: text(f, "supplies"), terms: num(f, "terms") },
            });
            if (ok) {
              setDialog(null);
              notify("Supplier saved");
            }
          }}
        >
          <div className="form-grid">
            <label className="span-2">Company<input name="name" required maxLength={100} defaultValue={dialog.supplier?.name} /></label>
            <label>Contact person<input name="contact" required maxLength={80} defaultValue={dialog.supplier?.contact} /></label>
            <label>Phone<input name="phone" required maxLength={30} defaultValue={dialog.supplier?.phone} /></label>
            <label>Email<input name="email" type="email" required maxLength={150} defaultValue={dialog.supplier?.email} /></label>
            <label>Payment terms (days)<input name="terms" type="number" min={0} max={120} required defaultValue={dialog.supplier?.terms ?? 30} /></label>
            <label className="span-2">Supplies<input name="supplies" required maxLength={120} defaultValue={dialog.supplier?.supplies} /></label>
          </div>
          <button className="primary wide" disabled={busy}>Save supplier</button>
        </Modal>
      )}
    </>
  );
}

function PurchaseDialog({ data, busy, onClose, onSave }: {
  data: ViewProps["data"];
  busy: boolean;
  onClose: () => void;
  onSave: (p: { supplierId: string; expected: string; lines: Omit<Line, "key">[] }) => void;
}) {
  const [supplierId, setSupplierId] = useState(data.suppliers[0]?.id ?? "");
  // Start with the supplier's items that are below their reorder level.
  const suggest = (sid: string): Line[] => {
    const items = data.inventory.filter((i) => i.supplierId === sid && i.stock < i.reorder);
    return (items.length ? items : data.inventory.filter((i) => i.supplierId === sid).slice(0, 1)).map((i, key) => ({
      key,
      itemId: i.id,
      quantity: Math.max(1, i.reorder * 2 - i.stock),
      unitCost: i.unitCost,
    }));
  };
  const [lines, setLines] = useState<Line[]>(() => suggest(supplierId));
  const expected = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
  const total = lines.reduce((s, l) => s + l.quantity * l.unitCost, 0);
  const update = (key: number, patch: Partial<Line>) => setLines(lines.map((l) => (l.key === key ? { ...l, ...patch } : l)));
  return (
    <Modal
      eyebrow="PURCHASE ORDER"
      title="Order stock."
      onClose={onClose}
      wide
      onSubmit={(f) => onSave({ supplierId, expected: text(f, "expected"), lines: lines.map(({ itemId, quantity, unitCost }) => ({ itemId, quantity, unitCost })) })}
    >
      <div className="form-grid">
        <label>Supplier
          <select value={supplierId} onChange={(e) => { setSupplierId(e.target.value); setLines(suggest(e.target.value)); }}>
            {data.suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </label>
        <label>Expected delivery<input name="expected" type="date" required min={isoToday()} defaultValue={expected} /></label>
      </div>
      <fieldset className="line-items">
        <legend>Items</legend>
        {lines.map((l, i) => {
          const stock = data.inventory.find((x) => x.id === l.itemId);
          return (
            <div className="line-item" key={l.key}>
              <label>Item {i + 1}
                <select value={l.itemId} onChange={(e) => update(l.key, { itemId: e.target.value, unitCost: data.inventory.find((x) => x.id === e.target.value)?.unitCost ?? 0 })}>
                  {data.inventory.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
                </select>
              </label>
              <label>Qty{stock && ` (${stock.unit})`}
                <input type="number" min={1} step={1} required value={l.quantity} onChange={(e) => update(l.key, { quantity: Number(e.target.value) })} />
              </label>
              <label>Unit cost
                <input type="number" min={0} step={0.01} required value={l.unitCost} onChange={(e) => update(l.key, { unitCost: Number(e.target.value) })} />
              </label>
              <button type="button" className="icon-button" aria-label={`Remove item ${i + 1}`} disabled={lines.length === 1} onClick={() => setLines(lines.filter((x) => x.key !== l.key))}>
                <Minus size={16} />
              </button>
            </div>
          );
        })}
        <button type="button" className="text-button" disabled={lines.length >= 20} onClick={() => setLines([...lines, { key: Date.now(), itemId: data.inventory[0]?.id ?? "", quantity: 1, unitCost: data.inventory[0]?.unitCost ?? 0 }])}>
          <Plus size={15} />Add line
        </button>
      </fieldset>
      <div className="order-summary"><span>Order total</span><b>{rm(total)}</b></div>
      <button className="primary wide" disabled={busy || !lines.length}>Raise purchase order</button>
    </Modal>
  );
}

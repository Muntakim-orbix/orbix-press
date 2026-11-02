"use client";
import { useState } from "react";
import { Plus, Search } from "lucide-react";
import { allowed, stockCategories, type StockCategory, type StockItem } from "@/lib/erp-model";
import { Chips, count, dateLabel, Empty, Heading, Modal, num, rm, Stat, Status, text, type ViewProps } from "./ui";

type Dialog = { kind: "move"; item: StockItem } | { kind: "item"; item?: StockItem } | null;

export default function InventoryView({ data, role, busy, act, notify }: ViewProps) {
  const [category, setCategory] = useState<StockCategory | "All">("All");
  const [search, setSearch] = useState("");
  const [lowOnly, setLowOnly] = useState(false);
  const [dialog, setDialog] = useState<Dialog>(null);
  const edit = allowed(role, "stockEdit");
  const low = data.inventory.filter((i) => i.stock < i.reorder);
  const value = data.inventory.reduce((s, i) => s + i.stock * i.unitCost, 0);
  const onOrder = new Set(
    data.purchaseOrders.filter((p) => p.status === "ordered").flatMap((p) => p.lines.map((l) => l.itemId)),
  );
  const rows = data.inventory.filter(
    (i) =>
      (category === "All" || i.category === category) &&
      (!lowOnly || i.stock < i.reorder) &&
      (i.name + i.sku + i.location).toLowerCase().includes(search.toLowerCase()),
  );
  const supplier = (id: string) => data.suppliers.find((s) => s.id === id)?.name ?? "—";
  const itemName = (id: string) => data.inventory.find((i) => i.id === id)?.name ?? id;
  return (
    <>
      <Heading
        eyebrow="ERP / STOCK CONTROL"
        title="Ready for the next run."
        description="Paper, media, inks, plates and finishing stock. Jobs draw their materials automatically when they enter Printing, and stock can never fall below zero."
      >
        {edit && (
          <button className="primary" onClick={() => setDialog({ kind: "item" })}>
            <Plus size={16} />
            New stock item
          </button>
        )}
      </Heading>
      <div className="stats-grid four">
        <Stat label="STOCK VALUE" value={rm(value)} note="Weighted average cost" />
        <Stat label="ITEMS TRACKED" value={count(data.inventory.length)} note={`${stockCategories.length} categories`} />
        <Stat label="BELOW REORDER" value={count(low.length)} note={low.length ? `${low.filter((i) => onOrder.has(i.id)).length} already on order` : "All levels healthy"} />
        <Stat label="MOVEMENTS" value={count(data.movements.length)} note="Most recent shown below" />
      </div>
      <div className="erp-toolbar">
        <div className="search-field">
          <Search size={17} />
          <input aria-label="Search stock" placeholder="Search name, SKU or location…" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <label className="check-label">
          <input type="checkbox" checked={lowOnly} onChange={(e) => setLowOnly(e.target.checked)} />
          Below reorder level only
        </label>
      </div>
      <Chips label="Filter by category" options={stockCategories} value={category} onChange={setCategory} />
      <div className="panel table-wrap">
        <table>
          <thead>
            <tr>
              <th>Item</th>
              <th className="num">On hand</th>
              <th className="num">Reorder at</th>
              <th className="num">Value</th>
              <th>Status</th>
              {edit && <th><span className="sr-only">Actions</span></th>}
            </tr>
          </thead>
          <tbody>
            {rows.map((i) => (
              <tr key={i.id}>
                <td>
                  <strong>{i.name}</strong>
                  <small>{i.sku} · {i.location} · {supplier(i.supplierId)}</small>
                </td>
                <td className="num">{count(i.stock)} {i.unit}</td>
                <td className="num">{count(i.reorder)}</td>
                <td className="num">{rm(i.stock * i.unitCost)}<small>{rm(i.unitCost)} / {i.unit.replace(/s$/, "")}</small></td>
                <td>
                  {i.stock === 0 ? (
                    <Status tone="danger">Out of stock</Status>
                  ) : i.stock < i.reorder ? (
                    <Status tone="warning">{onOrder.has(i.id) ? "Low · on order" : "Reorder"}</Status>
                  ) : (
                    <Status tone="good">Healthy</Status>
                  )}
                </td>
                {edit && (
                  <td className="row-actions">
                    <button className="secondary" onClick={() => setDialog({ kind: "move", item: i })}>Move</button>
                    <button className="text-button" onClick={() => setDialog({ kind: "item", item: i })}>Edit</button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && <Empty title="No matching stock.">Try another category or search.</Empty>}
      </div>
      <div className="section-heading">
        <h2>Stock movements</h2>
        <span className="muted">Receipts, issues to jobs and count adjustments</span>
      </div>
      <div className="panel table-wrap">
        <table>
          <thead>
            <tr>
              <th>When</th>
              <th>Item</th>
              <th>Type</th>
              <th className="num">Quantity</th>
              <th className="num">Balance</th>
              <th>Reason</th>
            </tr>
          </thead>
          <tbody>
            {data.movements.slice(0, 25).map((m) => (
              <tr key={m.id}>
                <td>{dateLabel(m.at)}<small>{m.actor}</small></td>
                <td>{itemName(m.itemId)}</td>
                <td><span className="badge neutral">{m.kind}</span></td>
                <td className="num">{m.quantity > 0 ? "+" : ""}{count(m.quantity)}</td>
                <td className="num">{count(m.balance)}</td>
                <td>{m.reason}{m.reference && <small>{m.reference}</small>}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!data.movements.length && <Empty title="No movements yet." />}
      </div>
      {dialog?.kind === "move" && (
        <MoveDialog item={dialog.item} busy={busy} onClose={() => setDialog(null)} onSave={async (payload) => {
          if (await act({ action: "inventory", id: dialog.item.id, ...payload })) {
            setDialog(null);
            notify("Stock updated for " + dialog.item.name);
          }
        }} />
      )}
      {dialog?.kind === "item" && (
        <Modal
          eyebrow="STOCK ITEM"
          title={dialog.item ? "Edit stock item." : "Track a new material."}
          onClose={() => setDialog(null)}
          wide
          onSubmit={async (f) => {
            const ok = await act({
              action: "item.save",
              item: {
                id: dialog.item?.id,
                sku: text(f, "sku"),
                name: text(f, "name"),
                category: text(f, "category"),
                unit: text(f, "unit"),
                reorder: num(f, "reorder"),
                unitCost: num(f, "unitCost"),
                supplierId: text(f, "supplierId"),
                location: text(f, "location"),
              },
            });
            if (ok) {
              setDialog(null);
              notify(dialog.item ? "Stock item updated" : "Stock item added. Receive stock to set its balance.");
            }
          }}
        >
          <div className="form-grid">
            <label className="span-2">Name<input name="name" required maxLength={100} defaultValue={dialog.item?.name} /></label>
            <label>SKU<input name="sku" required maxLength={30} defaultValue={dialog.item?.sku} /></label>
            <label>Category
              <select name="category" defaultValue={dialog.item?.category ?? stockCategories[0]}>
                {stockCategories.map((c) => <option key={c}>{c}</option>)}
              </select>
            </label>
            <label>Unit<input name="unit" required maxLength={20} placeholder="sheets, m, pcs…" defaultValue={dialog.item?.unit} /></label>
            <label>Location<input name="location" required maxLength={40} defaultValue={dialog.item?.location} /></label>
            <label>Reorder level<input name="reorder" type="number" min={0} step={1} required defaultValue={dialog.item?.reorder ?? 0} /></label>
            <label>Unit cost (RM)<input name="unitCost" type="number" min={0} step={0.01} required defaultValue={dialog.item?.unitCost ?? 0} /></label>
            <label className="span-2">Preferred supplier
              <select name="supplierId" defaultValue={dialog.item?.supplierId}>
                {data.suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </label>
          </div>
          <button className="primary wide" disabled={busy}>{dialog.item ? "Save changes" : "Add item"}</button>
        </Modal>
      )}
    </>
  );
}

function MoveDialog({ item, busy, onClose, onSave }: {
  item: StockItem;
  busy: boolean;
  onClose: () => void;
  onSave: (p: { kind: string; delta: number; reason: string; reference: string }) => void;
}) {
  const [kind, setKind] = useState<"receive" | "issue" | "adjust">("receive");
  return (
    <Modal
      eyebrow="STOCK MOVEMENT"
      title={item.name}
      onClose={onClose}
      onSubmit={(f) => {
        const quantity = num(f, "quantity");
        // Counts record the new physical balance; the server stores the difference.
        const delta = kind === "adjust" ? quantity - item.stock : kind === "issue" ? -quantity : quantity;
        onSave({ kind, delta, reason: text(f, "reason"), reference: text(f, "reference") });
      }}
    >
      <p className="muted">{count(item.stock)} {item.unit} on hand · {item.location}</p>
      <div className="segmented erp-segmented" role="group" aria-label="Movement type">
        {(["receive", "issue", "adjust"] as const).map((k) => (
          <button type="button" key={k} aria-pressed={kind === k} className={kind === k ? "selected" : ""} onClick={() => setKind(k)}>
            {k === "receive" ? "Receive" : k === "issue" ? "Issue" : "Stock count"}
          </button>
        ))}
      </div>
      <label>
        {kind === "adjust" ? `Counted quantity (${item.unit})` : `Quantity (${item.unit})`}
        <input name="quantity" type="number" required step={1} min={kind === "adjust" ? 0 : 1} max={kind === "issue" ? item.stock : 10000} data-autofocus key={kind} />
      </label>
      <label>Reason<input name="reason" maxLength={120} placeholder={kind === "issue" ? "Spoilage, sample run…" : kind === "adjust" ? "Monthly count" : "Delivery from supplier"} /></label>
      <label>Reference<input name="reference" maxLength={40} placeholder="DO number, job ID…" /></label>
      <button className="primary wide" disabled={busy}>Record movement</button>
    </Modal>
  );
}

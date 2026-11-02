"use client";
import { useEffect, type ReactNode } from "react";
import { AlertTriangle, CheckCircle2, Clock3, X, XCircle } from "lucide-react";
import { useDialogFocus } from "@/hooks/useWorkspaceAccessibility";
import type {
  Employee,
  Expense,
  Leave,
  Machine,
  MaintenanceLog,
  PayrollRun,
  PurchaseOrder,
  StockItem,
  StockMovement,
  Supplier,
} from "@/lib/erp-model";
import type { Job, Role } from "@/lib/workspace";

export type ErpData = {
  orders: Job[];
  inventory: StockItem[];
  movements: StockMovement[];
  suppliers: Supplier[];
  purchaseOrders: PurchaseOrder[];
  machines: Machine[];
  maintenance: MaintenanceLog[];
  employees: Employee[];
  leave: Leave[];
  payroll: PayrollRun[];
  expenses: Expense[];
};
export type ViewProps = {
  data: ErpData;
  role: Role;
  busy: boolean;
  /** Sends an action to the workspace API; resolves to null on failure. */
  act: (payload: object) => Promise<unknown>;
  notify: (message: string) => void;
};

export const rm = (n: number) =>
  "RM " +
  n.toLocaleString("en-MY", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const count = (n: number) => n.toLocaleString("en-MY");
export const plural = (n: number, word: string, many = word + "s") =>
  `${count(n)} ${n === 1 ? word : many}`;
export const isoToday = () => new Date().toISOString().slice(0, 10);
export const isoMonth = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
export const monthLabel = (period: string) =>
  new Date(period + "-01T00:00:00").toLocaleDateString("en-MY", {
    month: "long",
    year: "numeric",
  });
export const dateLabel = (iso: string) =>
  new Date(iso.length === 10 ? iso + "T00:00:00" : iso).toLocaleDateString("en-MY", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

export function Heading({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string;
  title: string;
  description: string;
  children?: ReactNode;
}) {
  return (
    <div className="page-heading">
      <div className="heading-block">
        <span className="eyebrow">{eyebrow}</span>
        <h1>{title}</h1>
        <p className="muted">{description}</p>
      </div>
      {children && <div className="heading-actions">{children}</div>}
    </div>
  );
}

export function Stat({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="stat-card erp-stat">
      <span>{label}</span>
      <strong>{value}</strong>
      {note && <small>{note}</small>}
    </div>
  );
}

const tones = {
  good: CheckCircle2,
  warning: AlertTriangle,
  danger: XCircle,
  neutral: Clock3,
} as const;
/** State is carried by icon and label as well as color. */
export function Status({ tone, children }: { tone: keyof typeof tones; children: ReactNode }) {
  const Icon = tones[tone];
  return (
    <span className={"badge status " + tone}>
      <Icon size={12} aria-hidden="true" />
      {children}
    </span>
  );
}

export function Modal({
  eyebrow,
  title,
  onClose,
  onSubmit,
  children,
  wide,
}: {
  eyebrow: string;
  title: string;
  onClose: () => void;
  onSubmit: (form: FormData) => void | Promise<void>;
  children: ReactNode;
  wide?: boolean;
}) {
  useDialogFocus(true);
  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [onClose]);
  return (
    <div className="modal-backdrop">
      <form
        className={wide ? "modal erp-modal wide-modal" : "modal erp-modal"}
        role="dialog"
        aria-modal="true"
        aria-labelledby="erp-modal-title"
        onSubmit={(e) => {
          e.preventDefault();
          void onSubmit(new FormData(e.currentTarget));
        }}
      >
        <button type="button" className="modal-close" onClick={onClose} aria-label="Close">
          <X />
        </button>
        <span className="eyebrow">{eyebrow}</span>
        <h2 id="erp-modal-title">{title}</h2>
        {children}
      </form>
    </div>
  );
}

export function Chips<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly T[];
  value: T | "All";
  onChange: (v: T | "All") => void;
}) {
  return (
    <div className="chip-row" role="group" aria-label={label}>
      {(["All", ...options] as (T | "All")[]).map((o) => (
        <button
          type="button"
          key={o}
          className="chip"
          aria-pressed={value === o}
          onClick={() => onChange(o)}
        >
          {o}
        </button>
      ))}
    </div>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="empty-state">
      <h3>{title}</h3>
      {children && <p>{children}</p>}
    </div>
  );
}

export const text = (f: FormData, key: string) => String(f.get(key) ?? "").trim();
export const num = (f: FormData, key: string) => Number(f.get(key));

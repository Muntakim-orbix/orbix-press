/** ERP records shared by the server store and the staff workspace.
 * No Node imports: the client imports types, labels and the access map. */
import type { Role } from "@/lib/workspace";

export const stockCategories = [
  "Paper & board",
  "Wide-format media",
  "Inks & toners",
  "Plates & prepress",
  "Finishing",
  "Packaging",
  "Maintenance supplies",
] as const;
export type StockCategory = (typeof stockCategories)[number];
export type StockItem = {
  id: string;
  sku: string;
  name: string;
  category: StockCategory;
  unit: string;
  stock: number;
  reorder: number;
  unitCost: number;
  supplierId: string;
  location: string;
};
export type MovementKind = "receive" | "issue" | "adjust";
export type StockMovement = {
  id: string;
  itemId: string;
  kind: MovementKind;
  quantity: number;
  balance: number;
  reason: string;
  reference: string;
  actor: string;
  at: string;
};
export type Supplier = {
  id: string;
  name: string;
  contact: string;
  email: string;
  phone: string;
  supplies: string;
  terms: number;
};
export type PurchaseLine = { itemId: string; quantity: number; unitCost: number };
export type PurchaseOrder = {
  id: string;
  supplierId: string;
  status: "ordered" | "received" | "cancelled";
  lines: PurchaseLine[];
  total: number;
  expected: string;
  createdAt: string;
  createdBy: string;
  receivedAt?: string;
};

export const machineStatuses = ["running", "idle", "maintenance", "down"] as const;
export type MachineStatus = (typeof machineStatuses)[number];
export type Machine = {
  id: string;
  name: string;
  kind: string;
  location: string;
  status: MachineStatus;
  impressions: number;
  serviceEvery: number;
  lastService: string;
};
export type MaintenanceLog = {
  id: string;
  machineId: string;
  date: string;
  kind: "service" | "repair";
  description: string;
  cost: number;
  actor: string;
};

export const departments = [
  "Management",
  "Sales & customer service",
  "Prepress & design",
  "Press room",
  "Finishing",
  "Dispatch & logistics",
  "Accounts",
  "Human resources",
] as const;
export type Department = (typeof departments)[number];
export const employmentTypes = ["Full-time", "Part-time", "Contract"] as const;
export const employeeStatuses = ["active", "on leave", "resigned"] as const;
export type Employee = {
  id: string;
  code: string;
  name: string;
  email: string;
  phone: string;
  department: Department;
  position: string;
  type: (typeof employmentTypes)[number];
  joined: string;
  baseSalary: number;
  allowance: number;
  status: (typeof employeeStatuses)[number];
  annualLeave: number;
};
export const leaveKinds = ["Annual", "Medical", "Emergency", "Unpaid"] as const;
export type Leave = {
  id: string;
  employeeId: string;
  kind: (typeof leaveKinds)[number];
  from: string;
  to: string;
  days: number;
  reason: string;
  status: "pending" | "approved" | "rejected";
  decidedBy?: string;
};
export type PayrollLine = {
  employeeId: string;
  name: string;
  department: Department;
  base: number;
  allowance: number;
  overtimeHours: number;
  overtimePay: number;
  unpaidDays: number;
  unpaidDeduction: number;
  bonus: number;
  gross: number;
  epfEmployee: number;
  socsoEmployee: number;
  eisEmployee: number;
  otherDeduction: number;
  net: number;
  epfEmployer: number;
  socsoEmployer: number;
  eisEmployer: number;
};
export type PayrollRun = {
  id: string;
  period: string;
  status: "draft" | "approved" | "paid";
  lines: PayrollLine[];
  preparedBy: string;
  preparedById: string;
  approvedBy?: string;
  paidAt?: string;
};

export const expenseCategories = [
  "Materials",
  "Salaries",
  "Statutory contributions",
  "Rent",
  "Utilities",
  "Maintenance",
  "Delivery & transport",
  "Marketing",
  "Office & admin",
  "Other",
] as const;
export type ExpenseCategory = (typeof expenseCategories)[number];
export const paymentMethods = ["Bank transfer", "Cash", "Card", "Cheque"] as const;
export type Expense = {
  id: string;
  date: string;
  category: ExpenseCategory;
  payee: string;
  description: string;
  amount: number;
  method: (typeof paymentMethods)[number];
  status: "pending" | "paid";
  reference: string;
  source: "manual" | "purchase" | "payroll" | "maintenance";
  createdBy: string;
  paidAt?: string;
};

/** Who may read each module. Mutations are narrowed further on the server. */
export const access = {
  orders: ["admin", "designer", "production", "accounts"],
  crm: ["admin", "designer", "production", "accounts"],
  inventory: ["admin", "production", "accounts"],
  stockEdit: ["admin", "production"],
  purchasing: ["admin", "production", "accounts"],
  equipment: ["admin", "production"],
  employees: ["admin", "hr"],
  payroll: ["admin", "hr", "accounts"],
  payrollPrepare: ["admin", "hr"],
  payrollApprove: ["admin", "accounts"],
  expenses: ["admin", "accounts"],
  billing: ["admin", "accounts"],
} satisfies Record<string, Role[]>;
export function allowed(role: Role, area: keyof typeof access) {
  return (access[area] as Role[]).includes(role);
}

/** Materials drawn from stock when a job enters Printing: per piece, plus a
 * fixed amount per job. Imposition: 21 cards or 2 A4 brochures per SRA3 sheet;
 * desk calendars use seven sheets. Each figure includes about 5% make-ready
 * waste. Totals are rounded up to whole units. */
export const billOfMaterials: Record<
  string,
  { machine: string; materials: { itemId: string; perPiece: number; perJob?: number }[] }
> = {
  card: {
    machine: "digital",
    materials: [
      { itemId: "paper", perPiece: 0.05 },
      { itemId: "laminate", perPiece: 0.045 },
    ],
  },
  brochure: {
    machine: "offset",
    materials: [
      { itemId: "art-150", perPiece: 0.525 },
      { itemId: "plates", perPiece: 0, perJob: 8 },
    ],
  },
  banner: {
    machine: "wide",
    materials: [
      { itemId: "pp-banner", perPiece: 1.65 },
      { itemId: "rollup-stand", perPiece: 1 },
    ],
  },
  calendar: {
    machine: "digital",
    materials: [
      { itemId: "art-250", perPiece: 7.35 },
      { itemId: "wire-o", perPiece: 1 },
      { itemId: "easel-board", perPiece: 1 },
    ],
  },
};

const round = (n: number) => Math.round(n * 100) / 100;
/** Simplified Malaysian statutory estimates. EPF excludes overtime; SOCSO and
 * EIS use flat rates on wages up to RM 6,000 rather than the official brackets.
 * Verify against current KWSP/PERKESO tables before paying real staff. */
export function payrollLine(
  e: Employee,
  input: { overtimeHours: number; unpaidDays: number; bonus: number; otherDeduction: number },
): PayrollLine {
  const daily = e.baseSalary / 26;
  const overtimePay = round(input.overtimeHours * (daily / 8) * 1.5);
  const unpaidDeduction = round(Math.min(e.baseSalary, input.unpaidDays * daily));
  const gross = round(e.baseSalary + e.allowance + overtimePay + input.bonus - unpaidDeduction);
  const epfWage = gross - overtimePay;
  const insured = Math.min(gross, 6000);
  const epfEmployee = round(epfWage * 0.11);
  const socsoEmployee = round(insured * 0.005);
  const eisEmployee = round(insured * 0.002);
  const otherDeduction = round(input.otherDeduction);
  return {
    employeeId: e.id,
    name: e.name,
    department: e.department,
    base: e.baseSalary,
    allowance: e.allowance,
    overtimeHours: input.overtimeHours,
    overtimePay,
    unpaidDays: input.unpaidDays,
    unpaidDeduction,
    bonus: round(input.bonus),
    gross,
    epfEmployee,
    socsoEmployee,
    eisEmployee,
    otherDeduction,
    net: round(gross - epfEmployee - socsoEmployee - eisEmployee - otherDeduction),
    epfEmployer: round(epfWage * (epfWage <= 5000 ? 0.13 : 0.12)),
    socsoEmployer: round(insured * 0.0175),
    eisEmployer: round(insured * 0.002),
  };
}
export function payrollTotals(lines: PayrollLine[]) {
  const sum = (key: keyof PayrollLine) =>
    round(lines.reduce((s, l) => s + (l[key] as number), 0));
  const employer = round(sum("epfEmployer") + sum("socsoEmployer") + sum("eisEmployer"));
  return { gross: sum("gross"), net: sum("net"), employer, cost: round(sum("gross") + employer) };
}
export function serviceDue(m: Machine) {
  const due = new Date(m.lastService);
  due.setDate(due.getDate() + m.serviceEvery);
  return due;
}

import { randomBytes } from "node:crypto";
import {
  allowed,
  billOfMaterials,
  departments,
  employeeStatuses,
  employmentTypes,
  expenseCategories,
  leaveKinds,
  machineStatuses,
  paymentMethods,
  payrollLine,
  payrollTotals,
  stockCategories,
  type Employee,
  type Expense,
  type MovementKind,
  type StockItem,
} from "@/lib/erp-model";
import {
  audit,
  db,
  emailValue,
  numberValue,
  requireRole,
  textValue,
  type Job,
  type User,
} from "@/lib/workspace";

const id = (prefix: string) => prefix + randomBytes(4).toString("hex").toUpperCase();
const now = () => new Date().toISOString();
const today = () => now().slice(0, 10);
const round = (n: number) => Math.round(n * 100) / 100;

function oneOf<T extends string>(v: unknown, options: readonly T[]): T {
  if (typeof v !== "string" || !options.includes(v as T)) throw new Error("Invalid option");
  return v as T;
}
function moneyValue(v: unknown, max = 1000000) {
  if (typeof v !== "number" || !Number.isFinite(v) || v < 0 || v > max)
    throw new Error("Invalid amount");
  return round(v);
}
function optionalText(v: unknown, max: number) {
  if (v === undefined || v === null || v === "") return "";
  if (typeof v !== "string" || v.length > max) throw new Error("Invalid text");
  return v.trim();
}
function dateValue(v: unknown) {
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v) || isNaN(Date.parse(v)))
    throw new Error("Invalid date");
  return v;
}
function find<T extends { id: string }>(list: T[], key: unknown, label: string) {
  const found = list.find((x) => x.id === key);
  if (!found) throw new Error(label + " not found");
  return found;
}
/** Working days between two dates, Monday to Saturday. */
function workingDays(from: string, to: string) {
  let days = 0;
  for (let d = new Date(from); d <= new Date(to); d.setDate(d.getDate() + 1))
    if (d.getDay() !== 0) days++;
  return days;
}

function move(item: StockItem, kind: MovementKind, quantity: number, reason: string, reference: string, u: User) {
  if (item.stock + quantity < 0) throw new Error("Insufficient stock: " + item.name);
  item.stock = round(item.stock + quantity);
  const t = db.company;
  t.movements.unshift({ id: id("mv-"), itemId: item.id, kind, quantity, balance: item.stock, reason, reference, actor: u.name, at: now() });
  t.movements = t.movements.slice(0, 400);
}
function addExpense(e: Omit<Expense, "id" | "createdBy">, u: User) {
  const record = { ...e, id: id("exp-"), createdBy: u.name };
  db.company.expenses.unshift(record);
  return record;
}

/** Records each role may read. Salary data stays with HR, accounts and admin. */
export function erpView(u: User) {
  const r = u.role, t = db.company;
  return {
    inventory: allowed(r, "inventory") ? t.inventory : [],
    movements: allowed(r, "inventory") ? t.movements.slice(0, 120) : [],
    suppliers: allowed(r, "purchasing") ? t.suppliers : [],
    purchaseOrders: allowed(r, "purchasing") ? t.purchaseOrders : [],
    machines: allowed(r, "equipment") ? t.machines : [],
    maintenance: allowed(r, "equipment") ? t.maintenance : [],
    employees: allowed(r, "employees") ? t.employees : [],
    leave: allowed(r, "employees") ? t.leave : [],
    payroll: allowed(r, "payroll") ? t.payroll : [],
    expenses: allowed(r, "expenses") ? t.expenses : [],
  };
}

/** Draw the job's materials and book the press. Throws before changing
 * anything if a material is short or the press is unavailable. Items or
 * machines the company does not track are skipped. */
export function startPrinting(order: Job, u: User) {
  const bom = billOfMaterials[order.design.product];
  if (!bom) return;
  const t = db.company;
  const machine = t.machines.find((m) => m.id === bom.machine);
  if (machine && (machine.status === "down" || machine.status === "maintenance"))
    throw new Error(machine.name + " is unavailable (" + machine.status + ")");
  const draws = bom.materials.flatMap((m) => {
    const item = t.inventory.find((i) => i.id === m.itemId);
    if (!item) return [];
    const quantity = Math.ceil(m.perPiece * order.quantity + (m.perJob ?? 0));
    if (item.stock < quantity)
      throw new Error(`Insufficient stock: ${item.name} needs ${quantity} ${item.unit}, ${item.stock} available`);
    return [{ item, quantity }];
  });
  for (const { item, quantity } of draws) move(item, "issue", -quantity, "Issued to job", order.id, u);
  if (machine) {
    machine.status = "running";
    machine.impressions += order.quantity;
    order.machine = machine.name;
  }
  if (draws.length) order.materials = draws.map(({ item, quantity }) => ({ itemId: item.id, name: item.name, quantity, unit: item.unit }));
}

/** Returns false when the action is not an ERP action. */
export function erpAction(b: Record<string, unknown>, u: User): boolean {
  const t = db.company;
  switch (b.action) {
    case "inventory": {
      requireRole(u, ["admin", "production"]);
      const item = find(t.inventory, b.id, "Item");
      const delta = numberValue(b.delta, -10000, 10000);
      if (delta === 0) throw new Error("Enter a quantity");
      const kind = b.kind === undefined ? (delta > 0 ? "receive" : "issue") : oneOf(b.kind, ["receive", "issue", "adjust"] as const);
      if ((kind === "receive" && delta < 0) || (kind === "issue" && delta > 0))
        throw new Error(kind === "receive" ? "Received quantity must be positive" : "Issued quantity must be negative");
      move(item, kind, delta, optionalText(b.reason, 120) || "Manual " + kind, optionalText(b.reference, 40), u);
      audit(`Inventory ${kind} ${item.name} ${delta > 0 ? "+" : ""}${delta}`, u);
      return true;
    }
    case "item.save": {
      requireRole(u, ["admin", "production"]);
      const v = (b.item ?? {}) as Record<string, unknown>;
      const fields = {
        sku: textValue(v.sku, 30).toUpperCase(),
        name: textValue(v.name, 100),
        category: oneOf(v.category, stockCategories),
        unit: textValue(v.unit, 20),
        reorder: numberValue(v.reorder, 0, 1000000),
        unitCost: moneyValue(v.unitCost, 100000),
        supplierId: find(t.suppliers, v.supplierId, "Supplier").id,
        location: textValue(v.location, 40),
      };
      if (t.inventory.some((x) => x.sku === fields.sku && x.id !== v.id)) throw new Error("SKU already exists");
      if (v.id) Object.assign(find(t.inventory, v.id, "Item"), fields);
      else t.inventory.push({ ...fields, id: id("item-").toLowerCase(), stock: 0 });
      audit((v.id ? "Updated" : "Added") + " stock item " + fields.name, u);
      return true;
    }
    case "supplier.save": {
      requireRole(u, ["admin", "production"]);
      const v = (b.supplier ?? {}) as Record<string, unknown>;
      const fields = {
        name: textValue(v.name, 100),
        contact: textValue(v.contact, 80),
        email: emailValue(v.email),
        phone: textValue(v.phone, 30),
        supplies: textValue(v.supplies, 120),
        terms: numberValue(v.terms, 0, 120),
      };
      if (v.id) Object.assign(find(t.suppliers, v.id, "Supplier"), fields);
      else t.suppliers.push({ ...fields, id: id("sup-").toLowerCase() });
      audit((v.id ? "Updated" : "Added") + " supplier " + fields.name, u);
      return true;
    }
    case "po.create": {
      requireRole(u, ["admin", "production"]);
      const supplier = find(t.suppliers, b.supplierId, "Supplier");
      if (!Array.isArray(b.lines) || !b.lines.length || b.lines.length > 20) throw new Error("Add 1–20 lines");
      const lines = (b.lines as Record<string, unknown>[]).map((l) => ({
        itemId: find(t.inventory, l?.itemId, "Item").id,
        quantity: numberValue(l?.quantity, 1, 1000000),
        unitCost: moneyValue(l?.unitCost, 100000),
      }));
      if (new Set(lines.map((l) => l.itemId)).size !== lines.length) throw new Error("Each item may appear once");
      const po = {
        id: id("PO-"),
        supplierId: supplier.id,
        status: "ordered" as const,
        lines,
        total: round(lines.reduce((s, l) => s + l.quantity * l.unitCost, 0)),
        expected: dateValue(b.expected),
        createdAt: now(),
        createdBy: u.name,
      };
      t.purchaseOrders.unshift(po);
      audit(`Raised ${po.id} · ${supplier.name}`, u);
      return true;
    }
    case "po.receive":
    case "po.cancel": {
      requireRole(u, ["admin", "production"]);
      const po = find(t.purchaseOrders, b.id, "Purchase order");
      if (po.status !== "ordered") throw new Error("Purchase order already " + po.status);
      if (b.action === "po.cancel") {
        po.status = "cancelled";
        audit("Cancelled " + po.id, u);
        return true;
      }
      for (const line of po.lines) {
        const item = find(t.inventory, line.itemId, "Item");
        // Weighted-average cost keeps stock valuation honest as prices move.
        item.unitCost = round((item.stock * item.unitCost + line.quantity * line.unitCost) / (item.stock + line.quantity));
        move(item, "receive", line.quantity, "Purchase order received", po.id, u);
      }
      po.status = "received";
      po.receivedAt = now();
      const supplier = find(t.suppliers, po.supplierId, "Supplier");
      addExpense({ date: today(), category: "Materials", payee: supplier.name, description: "Goods received · " + po.id, amount: po.total, method: "Bank transfer", status: "pending", reference: po.id, source: "purchase" }, u);
      audit(`Received ${po.id} into stock`, u);
      return true;
    }
    case "machine.status": {
      requireRole(u, ["admin", "production"]);
      const machine = find(t.machines, b.id, "Machine");
      machine.status = oneOf(b.status, machineStatuses);
      audit(`${machine.name} marked ${machine.status}`, u);
      return true;
    }
    case "machine.log": {
      requireRole(u, ["admin", "production"]);
      const machine = find(t.machines, b.id, "Machine");
      const log = {
        id: id("ml-"),
        machineId: machine.id,
        date: dateValue(b.date),
        kind: oneOf(b.kind, ["service", "repair"] as const),
        description: textValue(b.description, 200),
        cost: moneyValue(b.cost, 500000),
        actor: u.name,
      };
      if (log.date > today()) throw new Error("Maintenance date cannot be in the future");
      t.maintenance.unshift(log);
      if (log.kind === "service" && log.date > machine.lastService) machine.lastService = log.date;
      if (b.returnToService === true) machine.status = "idle";
      if (log.cost > 0)
        addExpense({ date: log.date, category: "Maintenance", payee: machine.name, description: log.description, amount: log.cost, method: "Bank transfer", status: "pending", reference: machine.id, source: "maintenance" }, u);
      audit(`Logged ${log.kind} · ${machine.name}`, u);
      return true;
    }
    case "employee.save": {
      requireRole(u, ["admin", "hr"]);
      const v = (b.employee ?? {}) as Record<string, unknown>;
      const fields = {
        name: textValue(v.name, 100),
        email: emailValue(v.email),
        phone: textValue(v.phone, 30),
        department: oneOf(v.department, departments),
        position: textValue(v.position, 80),
        type: oneOf(v.type, employmentTypes),
        joined: dateValue(v.joined),
        baseSalary: moneyValue(v.baseSalary, 100000),
        allowance: moneyValue(v.allowance, 50000),
        status: oneOf(v.status, employeeStatuses),
        annualLeave: numberValue(v.annualLeave, 0, 60),
      };
      if (t.employees.some((x) => x.email === fields.email && x.id !== v.id)) throw new Error("Email already belongs to an employee");
      if (v.id) Object.assign(find(t.employees, v.id, "Employee"), fields);
      else {
        const next = Math.max(0, ...t.employees.map((x) => Number(x.code.slice(4)) || 0)) + 1;
        t.employees.push({ ...fields, id: id("emp-").toLowerCase(), code: "EMP-" + String(next).padStart(3, "0") });
      }
      audit((v.id ? "Updated" : "Added") + " employee " + fields.name, u);
      return true;
    }
    case "leave.request": {
      requireRole(u, ["admin", "hr"]);
      const employee = find(t.employees, b.employeeId, "Employee");
      const from = dateValue(b.from), to = dateValue(b.to);
      if (to < from) throw new Error("Leave must end on or after its start");
      const days = workingDays(from, to);
      if (!days || days > 60) throw new Error("Leave must cover 1–60 working days");
      t.leave.unshift({ id: id("lv-"), employeeId: employee.id, kind: oneOf(b.kind, leaveKinds), from, to, days, reason: textValue(b.reason, 200), status: "pending" });
      audit("Leave requested · " + employee.name, u);
      return true;
    }
    case "leave.decide": {
      requireRole(u, ["admin", "hr"]);
      const request = find(t.leave, b.id, "Leave request");
      if (request.status !== "pending") throw new Error("Leave already " + request.status);
      if (typeof b.approve !== "boolean") throw new Error("Invalid decision");
      const employee = find(t.employees, request.employeeId, "Employee");
      if (b.approve && request.kind === "Annual") {
        if (employee.annualLeave < request.days) throw new Error(`${employee.name} has ${employee.annualLeave} annual leave days left`);
        employee.annualLeave -= request.days;
      }
      request.status = b.approve ? "approved" : "rejected";
      request.decidedBy = u.name;
      audit(`Leave ${request.status} · ${employee.name}`, u);
      return true;
    }
    case "payroll.create": {
      requireRole(u, ["admin", "hr"]);
      if (typeof b.period !== "string" || !/^\d{4}-(0[1-9]|1[0-2])$/.test(b.period)) throw new Error("Invalid period");
      const period = b.period;
      if (t.payroll.some((r) => r.period === period)) throw new Error("Payroll for " + period + " already exists");
      const unpaid = (e: Employee) =>
        t.leave
          .filter((l) => l.employeeId === e.id && l.kind === "Unpaid" && l.status === "approved" && l.from.startsWith(period))
          .reduce((s, l) => s + l.days, 0);
      const lines = t.employees
        .filter((e) => e.status !== "resigned")
        .map((e) => payrollLine(e, { overtimeHours: 0, unpaidDays: unpaid(e), bonus: 0, otherDeduction: 0 }));
      t.payroll.unshift({ id: "PAY-" + period, period, status: "draft", lines, preparedBy: u.name, preparedById: u.id });
      t.payroll.sort((a, c) => c.period.localeCompare(a.period));
      audit("Prepared payroll " + period, u);
      return true;
    }
    case "payroll.line": {
      requireRole(u, ["admin", "hr"]);
      const run = find(t.payroll, b.id, "Payroll");
      if (run.status !== "draft") throw new Error("Only draft payroll can be edited");
      const index = run.lines.findIndex((l) => l.employeeId === b.employeeId);
      if (index < 0) throw new Error("Employee not in this payroll");
      const employee = find(t.employees, b.employeeId, "Employee");
      const line = payrollLine(employee, {
        overtimeHours: moneyValue(b.overtimeHours, 104),
        unpaidDays: run.lines[index].unpaidDays,
        bonus: moneyValue(b.bonus, 100000),
        otherDeduction: moneyValue(b.otherDeduction, 50000),
      });
      if (line.net < 0) throw new Error("Deductions exceed gross pay");
      run.lines[index] = line;
      audit(`Payroll ${run.period} adjusted · ${employee.name}`, u);
      return true;
    }
    case "payroll.discard": {
      requireRole(u, ["admin", "hr"]);
      const run = find(t.payroll, b.id, "Payroll");
      if (run.status !== "draft") throw new Error("Only draft payroll can be discarded");
      t.payroll = t.payroll.filter((r) => r !== run);
      audit("Discarded draft payroll " + run.period, u);
      return true;
    }
    case "payroll.approve":
    case "payroll.pay": {
      requireRole(u, ["admin", "accounts"]);
      const run = find(t.payroll, b.id, "Payroll");
      if (b.action === "payroll.approve") {
        if (run.status !== "draft") throw new Error("Payroll already " + run.status);
        // Segregation of duties: whoever prepared the run cannot approve it.
        if (run.preparedById === u.id) throw new Error("Payroll must be approved by someone other than its preparer");
        run.status = "approved";
        run.approvedBy = u.name;
        audit("Approved payroll " + run.period, u);
        return true;
      }
      if (run.status !== "approved") throw new Error(run.status === "paid" ? "Payroll already paid" : "Payroll must be approved first");
      const totals = payrollTotals(run.lines);
      run.status = "paid";
      run.paidAt = now();
      addExpense({ date: today(), category: "Salaries", payee: "Staff payroll", description: "Payroll " + run.period, amount: totals.gross, method: "Bank transfer", status: "paid", reference: run.id, source: "payroll", paidAt: now() }, u);
      addExpense({ date: today(), category: "Statutory contributions", payee: "EPF, SOCSO and EIS", description: "Employer contributions " + run.period, amount: totals.employer, method: "Bank transfer", status: "paid", reference: run.id, source: "payroll", paidAt: now() }, u);
      audit("Paid payroll " + run.period, u);
      return true;
    }
    case "expense.create": {
      requireRole(u, ["admin", "accounts"]);
      const amount = moneyValue(b.amount);
      if (!amount) throw new Error("Amount must be above zero");
      const status = oneOf(b.status, ["pending", "paid"] as const);
      const date = dateValue(b.date);
      addExpense({ date, category: oneOf(b.category, expenseCategories), payee: textValue(b.payee, 100), description: textValue(b.description, 200), amount, method: oneOf(b.method, paymentMethods), status, reference: optionalText(b.reference, 40), source: "manual", ...(status === "paid" ? { paidAt: now() } : {}) }, u);
      audit(`Recorded expense RM ${amount.toFixed(2)} · ${b.category}`, u);
      return true;
    }
    case "expense.pay": {
      requireRole(u, ["admin", "accounts"]);
      const e = find(t.expenses, b.id, "Expense");
      if (e.status === "paid") throw new Error("Expense already paid");
      e.status = "paid";
      e.paidAt = now();
      e.method = oneOf(b.method ?? e.method, paymentMethods);
      audit(`Paid ${e.payee} RM ${e.amount.toFixed(2)}`, u);
      return true;
    }
    default:
      return false;
  }
}

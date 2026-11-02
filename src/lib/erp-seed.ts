import {
  payrollLine,
  payrollTotals,
  type Employee,
  type Expense,
  type Leave,
  type Machine,
  type MaintenanceLog,
  type PayrollRun,
  type PurchaseOrder,
  type StockItem,
  type StockMovement,
  type Supplier,
} from "@/lib/erp-model";

/** Demo records, dated relative to the server start so the workspace stays current. */
export function seedErp() {
  const now = new Date();
  const day = (offset: number) => {
    const d = new Date(now);
    d.setDate(d.getDate() + offset);
    return d.toISOString().slice(0, 10);
  };
  const month = (offset: number) => {
    const d = new Date(now.getFullYear(), now.getMonth() + offset, 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  };
  const suppliers: Supplier[] = [
    { id: "sup-paper", name: "Nusantara Paper Trading Sdn Bhd", contact: "Lim Wei Jie", email: "orders@nusantarapaper.example", phone: "+60 3-5122 8800", supplies: "Paper, board, packaging", terms: 30 },
    { id: "sup-ink", name: "Chromatech Inks (M) Sdn Bhd", contact: "Kavitha Raj", email: "sales@chromatech.example", phone: "+60 3-7931 2201", supplies: "Offset inks, toner, press chemicals", terms: 30 },
    { id: "sup-media", name: "WideJet Media Supplies", contact: "Hafiz Osman", email: "hello@widejet.example", phone: "+60 12-338 4410", supplies: "Banner media, latex ink, stands", terms: 14 },
    { id: "sup-finish", name: "Bindery Pro Solutions", contact: "Grace Chong", email: "support@binderypro.example", phone: "+60 3-8070 6655", supplies: "Laminates, foil, binding wire", terms: 30 },
    { id: "sup-plate", name: "PlateWorks Prepress", contact: "Ravi Menon", email: "ravi@plateworks.example", phone: "+60 16-221 9087", supplies: "CTP plates, developer", terms: 45 },
  ];
  const item = (
    id: string, sku: string, name: string, category: StockItem["category"], unit: string,
    stock: number, reorder: number, unitCost: number, supplierId: string, location: string,
  ): StockItem => ({ id, sku, name, category, unit, stock, reorder, unitCost, supplierId, location });
  const inventory: StockItem[] = [
    item("paper", "PB-350-SRA3", "Art card 350gsm matte · SRA3", "Paper & board", "sheets", 2400, 500, 0.62, "sup-paper", "Rack A1"),
    item("art-250", "PB-250-SRA3", "Art card 250gsm gloss · SRA3", "Paper & board", "sheets", 3600, 1500, 0.41, "sup-paper", "Rack A2"),
    item("art-150", "PB-150-SRA3", "Art paper 150gsm gloss · SRA3", "Paper & board", "sheets", 5200, 2000, 0.22, "sup-paper", "Rack A3"),
    item("bond-80", "PB-080-A4", "Woodfree bond 80gsm · A4 ream", "Paper & board", "reams", 64, 20, 11.5, "sup-paper", "Rack B1"),
    item("kraft-300", "PB-K300-SRA3", "Kraft board 300gsm · SRA3", "Paper & board", "sheets", 380, 400, 0.58, "sup-paper", "Rack A4"),
    item("sticker", "PB-STK-SRA3", "Mirrorcoat sticker paper · SRA3", "Paper & board", "sheets", 900, 300, 0.95, "sup-paper", "Rack B2"),
    item("pp-banner", "WF-PP-1270", "PP banner film 1.27 m", "Wide-format media", "m", 300, 100, 4.2, "sup-media", "Media rack"),
    item("vinyl", "WF-VNL-1370", "Self-adhesive vinyl 1.37 m", "Wide-format media", "m", 140, 100, 5.8, "sup-media", "Media rack"),
    item("rollup-stand", "WF-RUS-085", "Roll-up stand 85 × 200 cm", "Wide-format media", "pcs", 120, 30, 38, "sup-media", "Store room"),
    item("ink-cmyk", "IN-OFF-CMYK", "Offset process ink set CMYK · 1 kg", "Inks & toners", "sets", 8, 10, 260, "sup-ink", "Ink cabinet"),
    item("ink-pantone", "IN-PMS-MIX", "Pantone base inks · 1 kg", "Inks & toners", "tins", 18, 6, 95, "sup-ink", "Ink cabinet"),
    item("toner", "IN-DIG-TNR", "Digital press toner cartridge", "Inks & toners", "cartridges", 12, 8, 420, "sup-ink", "Ink cabinet"),
    item("latex-ink", "IN-LTX-775", "Latex ink cartridge 775 ml", "Inks & toners", "cartridges", 6, 4, 610, "sup-media", "Ink cabinet"),
    item("plates", "PP-CTP-525", "CTP thermal plate 525 × 459", "Plates & prepress", "plates", 220, 100, 14.5, "sup-plate", "Prepress"),
    item("developer", "PP-DEV-20L", "Plate developer 20 L", "Plates & prepress", "cans", 4, 2, 185, "sup-plate", "Chemical store"),
    item("laminate", "FN-BOPP-M320", "Matte BOPP laminate film 320 mm", "Finishing", "m", 3000, 800, 0.18, "sup-finish", "Finishing bay"),
    item("foil", "FN-FOIL-GLD", "Gold hot-stamping foil 64 mm", "Finishing", "rolls", 9, 4, 78, "sup-finish", "Finishing bay"),
    item("wire-o", "FN-WIRE-516", "Wire-O binding loop 5/16\"", "Finishing", "pcs", 1500, 600, 0.35, "sup-finish", "Finishing bay"),
    item("easel-board", "FN-EASEL-24", "Calendar easel board 240 mm", "Finishing", "pcs", 650, 300, 1.4, "sup-paper", "Store room"),
    item("cartons", "PK-CTN-A4", "Shipping carton A4 double-wall", "Packaging", "pcs", 420, 200, 2.1, "sup-paper", "Dispatch"),
    item("shrink", "PK-SHR-450", "Shrink-wrap film 450 mm", "Packaging", "rolls", 5, 3, 120, "sup-paper", "Dispatch"),
    item("blanket", "MS-BLK-SM52", "Offset blanket SM 52", "Maintenance supplies", "pcs", 3, 2, 340, "sup-ink", "Press room"),
    item("fount", "MS-FNT-20L", "Fountain solution concentrate 20 L", "Maintenance supplies", "cans", 3, 2, 165, "sup-ink", "Chemical store"),
    item("wash", "MS-WSH-20L", "Blanket and roller wash 20 L", "Maintenance supplies", "cans", 1, 2, 140, "sup-ink", "Chemical store"),
  ];
  const purchaseOrders: PurchaseOrder[] = [
    { id: "PO-1041", supplierId: "sup-ink", status: "ordered", lines: [{ itemId: "ink-cmyk", quantity: 6, unitCost: 255 }, { itemId: "wash", quantity: 4, unitCost: 140 }], total: 2090, expected: day(4), createdAt: day(-3) + "T09:20:00.000Z", createdBy: "Sara Lim" },
    { id: "PO-1038", supplierId: "sup-paper", status: "received", lines: [{ itemId: "paper", quantity: 2000, unitCost: 0.62 }, { itemId: "art-150", quantity: 4000, unitCost: 0.22 }], total: 2120, expected: day(-12), createdAt: day(-20) + "T02:10:00.000Z", createdBy: "Sara Lim", receivedAt: day(-12) + "T07:45:00.000Z" },
  ];
  const movements: StockMovement[] = [
    { id: "mv-1", itemId: "paper", kind: "receive", quantity: 2000, balance: 2600, reason: "Purchase order received", reference: "PO-1038", actor: "Sara Lim", at: day(-12) + "T07:45:00.000Z" },
    { id: "mv-2", itemId: "art-150", kind: "receive", quantity: 4000, balance: 6100, reason: "Purchase order received", reference: "PO-1038", actor: "Sara Lim", at: day(-12) + "T07:46:00.000Z" },
    { id: "mv-3", itemId: "paper", kind: "issue", quantity: -200, balance: 2400, reason: "Issued to job", reference: "PR-7A31C2", actor: "Sara Lim", at: day(-6) + "T03:15:00.000Z" },
    { id: "mv-4", itemId: "art-150", kind: "issue", quantity: -900, balance: 5200, reason: "Issued to job", reference: "PR-55E0B9", actor: "Sara Lim", at: day(-4) + "T05:30:00.000Z" },
  ];
  const machines: Machine[] = [
    { id: "offset", name: "Heidelberg Speedmaster SM 52-4", kind: "4-colour offset press", location: "Press room", status: "running", impressions: 18420000, serviceEvery: 90, lastService: day(-71) },
    { id: "digital", name: "Konica Minolta AccurioPress C4080", kind: "Digital production press", location: "Digital room", status: "running", impressions: 2384000, serviceEvery: 60, lastService: day(-24) },
    { id: "wide", name: "HP Latex 365", kind: "Wide-format printer", location: "Wide-format bay", status: "idle", impressions: 41250, serviceEvery: 120, lastService: day(-40) },
    { id: "ctp", name: "Screen PlateRite 4300", kind: "Computer-to-plate", location: "Prepress", status: "running", impressions: 96300, serviceEvery: 180, lastService: day(-150) },
    { id: "guillotine", name: "Polar 78 guillotine", kind: "Programmable cutter", location: "Finishing bay", status: "maintenance", impressions: 0, serviceEvery: 90, lastService: day(-96) },
    { id: "laminator", name: "Komfi Amiga 52 laminator", kind: "Thermal laminator", location: "Finishing bay", status: "running", impressions: 0, serviceEvery: 120, lastService: day(-33) },
  ];
  const maintenance: MaintenanceLog[] = [
    { id: "ml-1", machineId: "digital", date: day(-24), kind: "service", description: "Scheduled service, fuser and drum unit check", cost: 1450, actor: "Sara Lim" },
    { id: "ml-2", machineId: "guillotine", date: day(-2), kind: "repair", description: "Blade dull; replacement blade ordered", cost: 0, actor: "Sara Lim" },
  ];
  const person = (
    id: string, code: string, name: string, email: string, phone: string, department: Employee["department"],
    position: string, joined: string, baseSalary: number, allowance: number, type: Employee["type"] = "Full-time",
    status: Employee["status"] = "active", annualLeave = 14,
  ): Employee => ({ id, code, name, email, phone, department, position, type, joined, baseSalary, allowance, status, annualLeave });
  const employees: Employee[] = [
    person("emp-01", "EMP-001", "Daniel Lee", "admin@press.demo", "+60 12-201 4455", "Management", "General manager", "2016-03-01", 12500, 1500, "Full-time", "active", 18),
    person("emp-02", "EMP-002", "Sara Lim", "production@press.demo", "+60 12-388 1042", "Press room", "Production manager", "2017-07-15", 6800, 600, "Full-time", "active", 16),
    person("emp-03", "EMP-003", "Jason Tan", "designer@press.demo", "+60 17-552 9081", "Prepress & design", "Senior prepress designer", "2019-01-07", 4600, 300),
    person("emp-04", "EMP-004", "Aisha Rahman", "accounts@press.demo", "+60 19-774 3120", "Accounts", "Accounts executive", "2020-05-04", 4200, 250),
    person("emp-05", "EMP-005", "Priya Nair", "hr@press.demo", "+60 12-660 2318", "Human resources", "HR & admin executive", "2021-02-01", 4300, 250),
    person("emp-06", "EMP-006", "Muhammad Hakim", "hakim@thepress.example", "+60 11-2345 6789", "Press room", "Offset press operator", "2018-09-10", 3300, 400),
    person("emp-07", "EMP-007", "Tan Kok Wai", "kokwai@thepress.example", "+60 16-889 2310", "Press room", "Digital press operator", "2022-04-18", 2900, 300),
    person("emp-08", "EMP-008", "Siti Nur Aisyah", "aisyah@thepress.example", "+60 13-440 7781", "Prepress & design", "Prepress operator", "2023-08-01", 2800, 200),
    person("emp-09", "EMP-009", "Rajesh Kumar", "rajesh@thepress.example", "+60 12-905 6672", "Finishing", "Finishing supervisor", "2019-11-11", 3100, 300),
    person("emp-10", "EMP-010", "Nurul Izzah", "izzah@thepress.example", "+60 14-221 0934", "Finishing", "Finishing assistant", "2024-06-03", 1900, 150, "Full-time", "on leave", 8),
    person("emp-11", "EMP-011", "Wong Mei Ling", "meiling@thepress.example", "+60 12-377 5560", "Sales & customer service", "Account manager", "2020-10-12", 3800, 500),
    person("emp-12", "EMP-012", "Arif Hamzah", "arif@thepress.example", "+60 17-618 2049", "Dispatch & logistics", "Delivery driver", "2022-01-17", 2200, 350),
    person("emp-13", "EMP-013", "Chloe Yap", "chloe@thepress.example", "+60 18-207 3318", "Sales & customer service", "Customer service (part-time)", "2025-03-03", 1500, 0, "Part-time", "active", 7),
  ];
  const leave: Leave[] = [
    { id: "lv-1", employeeId: "emp-10", kind: "Medical", from: day(-1), to: day(2), days: 4, reason: "Hospitalisation leave", status: "approved", decidedBy: "Priya Nair" },
    { id: "lv-2", employeeId: "emp-06", kind: "Annual", from: day(9), to: day(11), days: 3, reason: "Family trip", status: "pending" },
    { id: "lv-3", employeeId: "emp-12", kind: "Unpaid", from: day(14), to: day(14), days: 1, reason: "Personal matter", status: "pending" },
  ];
  const previous = month(-1);
  const lines = employees.map((e) =>
    payrollLine(e, {
      overtimeHours: e.department === "Press room" ? 12 : 0,
      unpaidDays: 0,
      bonus: 0,
      otherDeduction: e.baseSalary > 4000 ? Math.round(e.baseSalary * 0.04) : 0,
    }),
  );
  const payroll: PayrollRun[] = [
    { id: "PAY-" + previous, period: previous, status: "paid", lines, preparedBy: "Priya Nair", preparedById: "", approvedBy: "Aisha Rahman", paidAt: previous + "-28T08:00:00.000Z" },
  ];
  const totals = payrollTotals(lines);
  let n = 0;
  const expense = (
    date: string, category: Expense["category"], payee: string, description: string, amount: number,
    status: Expense["status"] = "paid", source: Expense["source"] = "manual", reference = "",
    method: Expense["method"] = "Bank transfer",
  ): Expense => ({ id: "exp-" + ++n, date, category, payee, description, amount, method, status, reference, source, createdBy: "Aisha Rahman", ...(status === "paid" ? { paidAt: date + "T08:00:00.000Z" } : {}) });
  const expenses: Expense[] = [
    expense(day(-1), "Utilities", "Electricity provider", "Factory electricity, last billing cycle", 6840, "pending", "manual", "ELEC-" + previous),
    expense(day(-2), "Maintenance", "Polar service agent", "Guillotine blade replacement (deposit)", 450, "pending", "maintenance", "guillotine"),
    expense(day(-5), "Delivery & transport", "Courier account", "Same-day deliveries, week 1", 386.5),
    expense(day(-8), "Office & admin", "Office supplies store", "Stationery and pantry", 212.3, "paid", "manual", "", "Card"),
    expense(day(-12), "Materials", suppliers[0].name, "Paper restock", 2120, "pending", "purchase", "PO-1038"),
    expense(previous + "-01", "Rent", "Shah Alam Industrial Park", "Factory and office rent", 9500),
    expense(previous + "-06", "Utilities", "Electricity provider", "Factory electricity", 7120),
    expense(previous + "-06", "Utilities", "Water and internet", "Water and fibre broadband", 640),
    expense(previous + "-14", "Marketing", "Social media ads", "Festive season campaign", 1800, "paid", "manual", "", "Card"),
    expense(previous + "-18", "Materials", suppliers[1].name, "Ink and chemicals", 3460, "paid", "purchase", "PO-1031"),
    expense(previous + "-21", "Delivery & transport", "Courier account", "Monthly courier statement", 1245),
    expense(previous + "-28", "Salaries", "Staff payroll", "Payroll " + previous, totals.gross, "paid", "payroll", "PAY-" + previous),
    expense(previous + "-28", "Statutory contributions", "EPF, SOCSO and EIS", "Employer contributions " + previous, totals.employer, "paid", "payroll", "PAY-" + previous),
  ];
  return { suppliers, inventory, purchaseOrders, movements, machines, maintenance, employees, leave, payroll, expenses };
}


export type ErpRecords = ReturnType<typeof seedErp>;

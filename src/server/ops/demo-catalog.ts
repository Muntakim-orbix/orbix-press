import type { Role } from "@/server/auth/permissions";
import type { schema } from "@/server/db";

/**
 * Demo catalogue for local development, e2e and preview deployments, ported from the
 * figures in src/data/mockData.ts (RM → integer sen). Never seeded in production.
 */
type Insert<T extends { $inferInsert: unknown }> = T["$inferInsert"];

export const DEMO_EMAIL_DOMAIN = "demo.orbix.test";

export const demoStaff: { role: Exclude<Role, "customer">; name: string }[] = [
  { role: "admin", name: "Nurul Huda binti Ismail" },
  { role: "sales", name: "Aina Sofea binti Zulkifli" },
  { role: "prepress", name: "Jason Tan Kah Wai" },
  { role: "production", name: "Rizal Hakim bin Musa" },
  { role: "finishing", name: "Muthu Kumar a/l Subramaniam" },
  { role: "dispatch", name: "Hafiz bin Osman" },
  { role: "accounts", name: "Siti Sarah binti Kamarudin" },
];

export const demoCustomers = [
  { key: "kopikita", name: "Ahmad Faiz bin Razak", company: "Kopi Kita Roastery Sdn Bhd", phone: "+60 12-388 9420" },
  { key: "bintang", name: "Lim Wei Ming", company: "Bintang Tech Solutions Sdn Bhd", phone: "+60 3-2710 8899" },
];

export const demoMaterials: Insert<typeof schema.materials>[] = [
  { sku: "PAP-AC260-SRA3", name: "260gsm Art Card (SRA3)", category: "paper", unit: "sheet", onHand: "12000", reorderLevel: "4000", wasteAllowanceBp: 300, avgCostSen: 14, location: "Rack A1" },
  { sku: "PAP-AC310-SRA3", name: "310gsm FSC Art Card (SRA3)", category: "paper", unit: "sheet", onHand: "14500", reorderLevel: "5000", wasteAllowanceBp: 300, avgCostSen: 18, location: "Rack A2" },
  { sku: "PAP-IV350-SRA3", name: "350gsm Textured Ivory Card (SRA3)", category: "paper", unit: "sheet", onHand: "2500", reorderLevel: "1000", wasteAllowanceBp: 300, avgCostSen: 32, location: "Rack A3" },
  { sku: "PAP-GL128-B2", name: "128gsm Gloss Art Paper (B2)", category: "paper", unit: "sheet", onHand: "9000", reorderLevel: "4000", wasteAllowanceBp: 300, avgCostSen: 7, location: "Rack B1" },
  { sku: "PAP-AP157-B2", name: "157gsm Matte Art Paper (B2)", category: "paper", unit: "sheet", onHand: "3800", reorderLevel: "5000", wasteAllowanceBp: 300, avgCostSen: 11, location: "Rack B2" },
  { sku: "PAP-AC230-SRA3", name: "230gsm Art Card (SRA3)", category: "paper", unit: "sheet", onHand: "6000", reorderLevel: "2000", wasteAllowanceBp: 300, avgCostSen: 13, location: "Rack A4" },
  { sku: "MED-TARP380", name: "380gsm Outdoor UV Tarpaulin (3.2 m roll)", category: "media", unit: "m2", onHand: "960", reorderLevel: "1280", wasteAllowanceBp: 500, avgCostSen: 181, location: "Media bay" },
  { sku: "MED-PP180", name: "180mic Synthetic PP Matte Film (1.27 m roll)", category: "media", unit: "m2", onHand: "300", reorderLevel: "150", wasteAllowanceBp: 500, avgCostSen: 450, location: "Media bay" },
  { sku: "MED-PVC440", name: "440gsm Blockout PVC (3.2 m roll)", category: "media", unit: "m2", onHand: "480", reorderLevel: "320", wasteAllowanceBp: 500, avgCostSen: 260, location: "Media bay" },
  { sku: "INK-TOYO-CMYK", name: "Toyo HyUnity Process CMYK Offset Ink", category: "ink", unit: "kg", onHand: "42", reorderLevel: "20", avgCostSen: 6800, location: "Ink room" },
  { sku: "PLT-CTP-XL75", name: "CTP Thermal Plate (XL 75)", category: "plate", unit: "pcs", onHand: "180", reorderLevel: "60", avgCostSen: 2500, location: "Plate room" },
  { sku: "FIN-WIREO-GOLD", name: "Gold Wire-O Twin-Loop Strips", category: "finishing", unit: "pcs", onHand: "1850", reorderLevel: "1000", avgCostSen: 45, location: "Bindery" },
  { sku: "PKG-CARTON-S", name: "Small Shipping Carton", category: "packaging", unit: "pcs", onHand: "800", reorderLevel: "300", avgCostSen: 150, location: "Dispatch" },
];

/** Paper stocks reference materials by SKU; the seed resolves the ids. */
export const demoPaperStocks: (Omit<Insert<typeof schema.paperStocks>, "materialId"> & { materialSku: string })[] = [
  { code: "AC260", name: "260gsm Art Card (Standard Matte)", kind: "sheet", gsm: 260, sheetWMm: 320, sheetHMm: 450, costPerSheetSen: 14, materialSku: "PAP-AC260-SRA3" },
  { code: "AC310", name: "310gsm Art Card", kind: "sheet", gsm: 310, sheetWMm: 320, sheetHMm: 450, costPerSheetSen: 18, materialSku: "PAP-AC310-SRA3" },
  { code: "IV350", name: "350gsm Luxury Textured Ivory Card", kind: "sheet", gsm: 350, sheetWMm: 320, sheetHMm: 450, costPerSheetSen: 32, materialSku: "PAP-IV350-SRA3" },
  { code: "GL128", name: "128gsm Gloss Art Paper", kind: "sheet", gsm: 128, sheetWMm: 520, sheetHMm: 720, costPerSheetSen: 7, materialSku: "PAP-GL128-B2" },
  { code: "MA157", name: "157gsm Matte Art Paper", kind: "sheet", gsm: 157, sheetWMm: 520, sheetHMm: 720, costPerSheetSen: 11, materialSku: "PAP-AP157-B2" },
  { code: "AC230", name: "230gsm Art Card", kind: "sheet", gsm: 230, sheetWMm: 320, sheetHMm: 450, costPerSheetSen: 13, materialSku: "PAP-AC230-SRA3" },
  { code: "TARP380", name: "380gsm Heavy-Duty Outdoor Tarpaulin", kind: "roll", rollWMm: 3200, costPerM2Sen: 181, materialSku: "MED-TARP380" },
  { code: "PP180", name: "180mic Synthetic PP Matte Film", kind: "roll", rollWMm: 1270, costPerM2Sen: 450, materialSku: "MED-PP180" },
  { code: "PVC440", name: "440gsm Blockout Double-Sided PVC", kind: "roll", rollWMm: 3200, costPerM2Sen: 260, materialSku: "MED-PVC440" },
];

export const demoInkOptions: Insert<typeof schema.inkOptions>[] = [
  { code: "4/0", colorsFront: 4, colorsBack: 0 },
  { code: "4/4", colorsFront: 4, colorsBack: 4 },
  { code: "4/1", colorsFront: 4, colorsBack: 1 },
  { code: "1/0", colorsFront: 1, colorsBack: 0 },
  { code: "1/1", colorsFront: 1, colorsBack: 1 },
];

export const demoFinishingOps: Insert<typeof schema.finishingOps>[] = [
  { code: "CUT", name: "Guillotine cutting", setupSen: 1000, perSheetSen: 2, wastePctBp: 100, machineType: "cutter", minutesSetup: 10, unitsPerHour: 3000 },
  { code: "LAM-MATTE", name: "Matte lamination", setupSen: 2500, perSheetSen: 15, wastePctBp: 100, machineType: "laminator", minutesSetup: 15, unitsPerHour: 1200 },
  { code: "LAM-GLOSS", name: "Gloss lamination", setupSen: 2500, perSheetSen: 14, wastePctBp: 100, machineType: "laminator", minutesSetup: 15, unitsPerHour: 1200 },
  { code: "SPOT-UV", name: "Raised spot UV", setupSen: 8000, perSheetSen: 25, wastePctBp: 200, machineType: "uv", minutesSetup: 20, unitsPerHour: 800 },
  { code: "FOIL-GOLD", name: "Hot gold foil stamping", setupSen: 12000, perUnitSen: 4, wastePctBp: 200, machineType: "foil", minutesSetup: 30, unitsPerHour: 1500 },
  { code: "ROUND-4R", name: "Round corners (4R)", setupSen: 500, perUnitSen: 1, machineType: "cutter", minutesSetup: 5, unitsPerHour: 4000 },
  { code: "FOLD-TRI", name: "Machine tri-fold (DL roll fold)", setupSen: 2000, perUnitSen: 2, wastePctBp: 100, machineType: "folder", minutesSetup: 15, unitsPerHour: 6000 },
  { code: "FOLD-BI", name: "Centre bi-fold with creasing", setupSen: 2000, perUnitSen: 3, wastePctBp: 100, machineType: "folder", minutesSetup: 15, unitsPerHour: 5000 },
  { code: "SADDLE", name: "Saddle stitch", setupSen: 3000, perUnitSen: 8, wastePctBp: 100, machineType: "binder", minutesSetup: 20, unitsPerHour: 1500 },
  { code: "WIREO-GOLD", name: "Gold Wire-O binding", setupSen: 3000, perUnitSen: 120, wastePctBp: 100, machineType: "binder", minutesSetup: 20, unitsPerHour: 300 },
  { code: "EYELETS", name: "8 brass eyelets + rope hemming", perUnitSen: 400, minutesSetup: 5, unitsPerHour: 20 },
  { code: "POLE-POCKET", name: "PVC pipe pocket top & bottom", perUnitSen: 600, minutesSetup: 5, unitsPerHour: 15 },
  { code: "STANDEE", name: "Pull-up aluminium standee + carry bag", perUnitSen: 6500, minutesSetup: 0, unitsPerHour: 30 },
];

export const demoProductRules: (Omit<Insert<typeof schema.productRules>, "packagingMaterialId"> & { packagingSku: string })[] = [
  {
    product: "visiting-card",
    allowedStocks: ["AC260", "AC310", "IV350"],
    allowedInkOptions: ["4/0", "4/4", "1/0", "1/1"],
    allowedFinishing: ["CUT", "LAM-MATTE", "LAM-GLOSS", "SPOT-UV", "FOIL-GOLD", "ROUND-4R"],
    minQty: 100, qtyStep: 100, digitalMaxSheets: 500, unitsPerCarton: 2000,
    packagingSku: "PKG-CARTON-S", minChargeSen: 3500, markupBp: 6000, expressMultiplierBp: 15000,
  },
  {
    product: "brochure",
    allowedStocks: ["GL128", "MA157", "AC260"],
    allowedInkOptions: ["4/0", "4/4", "4/1"],
    allowedFinishing: ["CUT", "FOLD-TRI", "FOLD-BI", "LAM-MATTE", "SADDLE"],
    minQty: 100, qtyStep: 50, digitalMaxSheets: 300, unitsPerCarton: 500,
    packagingSku: "PKG-CARTON-S", minChargeSen: 15000, markupBp: 5500, expressMultiplierBp: 15000,
  },
  {
    product: "calendar",
    allowedStocks: ["AC230", "AC260"],
    allowedInkOptions: ["4/0", "4/4"],
    allowedFinishing: ["CUT", "WIREO-GOLD", "SPOT-UV", "FOIL-GOLD"],
    minQty: 20, qtyStep: 10, digitalMaxSheets: 400, unitsPerCarton: 50,
    packagingSku: "PKG-CARTON-S", minChargeSen: 20000, markupBp: 6000, expressMultiplierBp: 15000,
  },
  {
    product: "banner",
    allowedStocks: ["TARP380", "PP180", "PVC440"],
    allowedInkOptions: ["4/0", "4/4"],
    allowedFinishing: ["EYELETS", "POLE-POCKET", "STANDEE"],
    minQty: 1, qtyStep: 1, digitalMaxSheets: 0, unitsPerCarton: 10,
    packagingSku: "PKG-CARTON-S", minChargeSen: 5000, markupBp: 7000, expressMultiplierBp: 15000,
  },
];

export const demoMachines: Insert<typeof schema.machines>[] = [
  { name: "Heidelberg Speedmaster XL 75-4", type: "offset", maxSheetWMm: 530, maxSheetHMm: 750, maxColors: 4, duplex: false, sheetsPerHour: 15000, makereadyMin: 25, makereadySheets: 50, runWasteBp: 300, hourlyRateSen: 18000, serviceIntervalImpressions: 5_000_000 },
  { name: "HP Indigo 7K Digital Press", type: "digital", maxSheetWMm: 330, maxSheetHMm: 482, maxColors: 4, duplex: true, sheetsPerHour: 1800, makereadyMin: 5, makereadySheets: 5, runWasteBp: 300, hourlyRateSen: 9000, serviceIntervalImpressions: 1_000_000 },
  { name: "Roland TrueVIS VG3-640", type: "large_format", maxSheetWMm: 1625, maxColors: 8, makereadyMin: 10, runWasteBp: 500, hourlyRateSen: 6000 },
  { name: "Duplo DuSense DDC-810 Spot UV", type: "uv", maxSheetWMm: 364, maxSheetHMm: 740, sheetsPerHour: 800, makereadyMin: 20, makereadySheets: 3, runWasteBp: 200, hourlyRateSen: 7000 },
  { name: "Polar 78 Guillotine", type: "cutter", maxSheetWMm: 780, maxSheetHMm: 780, sheetsPerHour: 3000, makereadyMin: 10, hourlyRateSen: 4000 },
  { name: "GMP Thermal Laminator", type: "laminator", maxSheetWMm: 520, maxSheetHMm: 720, sheetsPerHour: 1200, makereadyMin: 15, makereadySheets: 2, runWasteBp: 100, hourlyRateSen: 3500 },
  { name: "Horizon AFC-566 Folder", type: "folder", maxSheetWMm: 380, maxSheetHMm: 660, sheetsPerHour: 6000, makereadyMin: 15, runWasteBp: 100, hourlyRateSen: 3500 },
  { name: "Wire-O Binding Station", type: "binder", maxSheetWMm: 360, maxSheetHMm: 360, sheetsPerHour: 300, makereadyMin: 20, hourlyRateSen: 3000 },
  { name: "Kluge Foil Stamper", type: "foil", maxSheetWMm: 330, maxSheetHMm: 480, sheetsPerHour: 1500, makereadyMin: 30, makereadySheets: 10, runWasteBp: 200, hourlyRateSen: 5000 },
];

/** Defaults from 01-DOMAIN.md §1. The tax rate must be confirmed by accounts before launch. */
export const demoSettings: Record<string, unknown> = {
  "tax.rate_bp": 600,
  "tax.enabled": true,
  "company.profile": {
    name: "ORBIX Press (Demo)",
    address: "Lot 12, Jalan Industri 3, 47100 Puchong, Selangor",
    phone: "+60 3-0000 0000",
    email: `hello@${DEMO_EMAIL_DOMAIN}`,
  },
  "proof.link_ttl_days": 14,
  "quote.validity_days": 30,
  working_hours: { timezone: "Asia/Kuala_Lumpur", days: [1, 2, 3, 4, 5, 6], open: "08:00", close: "22:00" },
  holidays_source: "src/data/holidays.ts",
};

/** Process costs the pricing engine reads from the published price book (01-DOMAIN.md §5). */
export const demoPriceBookData = {
  currency: "MYR",
  plateCostSen: 2500,
  inkCostPerKgSen: 6800,
  clickCostSen: { colour: 12, mono: 3 },
  cartonCostSen: 150,
  mediaWasteBp: 500,
};

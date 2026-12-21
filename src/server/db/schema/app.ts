import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  check,
  customType,
  date,
  index,
  inet,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { user } from "./auth";

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
};

const bytea = customType<{ data: Buffer; driverData: Buffer }>({
  dataType: () => "bytea",
});

export const roleEnum = pgEnum("role", [
  "customer",
  "sales",
  "prepress",
  "production",
  "finishing",
  "dispatch",
  "accounts",
  "admin",
]);
export const productEnum = pgEnum("product", ["visiting-card", "brochure", "calendar", "banner"]);
export const designSourceEnum = pgEnum("design_source", [
  "store",
  "ai",
  "blank",
  "custom",
  "template-copy",
]);
export const designStatusEnum = pgEnum("design_status", ["draft", "locked"]);
export const assetKindEnum = pgEnum("asset_kind", [
  "upload",
  "export",
  "artwork",
  "proof",
  "imposition",
  "thumbnail",
  "delivery-note",
  "invoice",
]);
export const exportFormatEnum = pgEnum("export_format", ["pdf", "png"]);
export const paperKindEnum = pgEnum("paper_kind", ["sheet", "roll"]);
export const quoteSourceEnum = pgEnum("quote_source", ["instant", "sales"]);
export const quoteStatusEnum = pgEnum("quote_status", [
  "draft",
  "sent",
  "accepted",
  "rejected",
  "expired",
  "discarded",
  "converted",
]);
export const jobStatusEnum = pgEnum("job_status", [
  "intake",
  "prepress",
  "proofing",
  "plate_ready",
  "scheduled",
  "on_press",
  "finishing",
  "packing",
  "dispatched",
  "completed",
  "on_hold",
  "cancelled",
]);
export const priorityEnum = pgEnum("priority", ["normal", "rush"]);
export const assignmentFunctionEnum = pgEnum("assignment_function", [
  "sales_owner",
  "prepress",
  "operator",
  "finishing",
  "dispatch",
]);
export const materialCategoryEnum = pgEnum("material_category", [
  "paper",
  "media",
  "ink",
  "toner",
  "plate",
  "packaging",
  "finishing",
]);
export const materialUnitEnum = pgEnum("material_unit", ["sheet", "m2", "kg", "ml", "pcs", "roll"]);
export const stockMovementKindEnum = pgEnum("stock_movement_kind", [
  "receive",
  "reserve",
  "release",
  "consume",
  "waste",
  "adjust",
]);
export const machineTypeEnum = pgEnum("machine_type", [
  "offset",
  "digital",
  "large_format",
  "cutter",
  "folder",
  "binder",
  "laminator",
  "foil",
  "uv",
]);
export const machineStatusEnum = pgEnum("machine_status", ["available", "maintenance", "down"]);
export const slotStatusEnum = pgEnum("slot_status", [
  "planned",
  "in_progress",
  "done",
  "cancelled",
]);
export const finishingStatusEnum = pgEnum("finishing_status", [
  "pending",
  "in_progress",
  "done",
  "skipped",
]);
export const artworkSourceEnum = pgEnum("artwork_source", ["studio", "upload"]);
export const preflightStatusEnum = pgEnum("preflight_status", ["pending", "pass", "warn", "fail"]);
export const proofKindEnum = pgEnum("proof_kind", ["digital", "hard"]);
export const proofStatusEnum = pgEnum("proof_status", [
  "pending",
  "approved",
  "changes_requested",
  "superseded",
]);
export const shipmentMethodEnum = pgEnum("shipment_method", ["pickup", "own-delivery", "courier"]);
export const carrierEnum = pgEnum("carrier", ["Lalamove", "PosLaju", "GDEX", "J&T", "other"]);
export const invoiceStatusEnum = pgEnum("invoice_status", [
  "draft",
  "issued",
  "paid",
  "partially_paid",
  "void",
]);
export const invoiceLineSourceEnum = pgEnum("invoice_line_source", [
  "quote_line",
  "extra",
  "adjustment",
]);
export const paymentMethodEnum = pgEnum("payment_method", [
  "FPX Corporate",
  "DuitNow QR",
  "Bank Transfer",
  "Cheque",
  "Cash",
]);
export const outboxStatusEnum = pgEnum("outbox_status", ["pending", "sending", "sent", "failed"]);

export const userRoles = pgTable(
  "user_roles",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    role: roleEnum("role").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.role] })],
);

export const customers = pgTable(
  "customers",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    company: text("company"),
    email: text("email").notNull(),
    phone: text("phone"),
    billingAddress: jsonb("billing_address").$type<Record<string, unknown>>(),
    deliveryAddress: jsonb("delivery_address").$type<Record<string, unknown>>(),
    paymentTermsDays: integer("payment_terms_days").default(30).notNull(),
    notes: text("notes"),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    ...timestamps,
  },
  (table) => [
    index("customers_email_idx").on(table.email),
    index("customers_deleted_at_idx").on(table.deletedAt),
    check("customers_payment_terms_nonnegative", sql`${table.paymentTermsDays} >= 0`),
  ],
);

export const customerUsers = pgTable(
  "customer_users",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    customerId: uuid("customer_id")
      .notNull()
      .references(() => customers.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    ...timestamps,
  },
  (table) => [
    uniqueIndex("customer_users_user_id_unique").on(table.userId),
    index("customer_users_customer_idx").on(table.customerId),
  ],
);

export const auditLog = pgTable(
  "audit_log",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    actorUserId: text("actor_user_id").references(() => user.id, { onDelete: "set null" }),
    action: text("action").notNull(),
    entity: text("entity").notNull(),
    // text, not uuid: Better Auth user ids are text, and users are audited entities too.
    entityId: text("entity_id"),
    before: jsonb("before").$type<Record<string, unknown> | null>(),
    after: jsonb("after").$type<Record<string, unknown> | null>(),
    ip: inet("ip"),
    userAgent: text("user_agent"),
    requestId: text("request_id"),
    at: timestamp("at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("audit_log_entity_idx").on(table.entity, table.entityId),
    index("audit_log_at_idx").on(table.at),
    index("audit_log_actor_idx").on(table.actorUserId),
  ],
);

export const settings = pgTable(
  "settings",
  {
    key: text("key").primaryKey(),
    value: jsonb("value").notNull(),
    updatedBy: text("updated_by").references(() => user.id, { onDelete: "set null" }),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [index("settings_updated_by_idx").on(table.updatedBy)],
);

export const counters = pgTable(
  "counters",
  {
    key: text("key").notNull(),
    year: integer("year").notNull(),
    value: integer("value").default(0).notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.key, table.year] }),
    check("counters_value_nonnegative", sql`${table.value} >= 0`),
  ],
);

export const materials = pgTable(
  "materials",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    sku: text("sku").notNull().unique(),
    name: text("name").notNull(),
    category: materialCategoryEnum("category").notNull(),
    unit: materialUnitEnum("unit").notNull(),
    onHand: numeric("on_hand", { precision: 14, scale: 3 }).default("0").notNull(),
    reserved: numeric("reserved", { precision: 14, scale: 3 }).default("0").notNull(),
    reorderLevel: numeric("reorder_level", { precision: 14, scale: 3 }).default("0").notNull(),
    wasteAllowanceBp: integer("waste_allowance_bp").default(0).notNull(),
    avgCostSen: integer("avg_cost_sen").default(0).notNull(),
    location: text("location"),
    active: boolean("active").default(true).notNull(),
    ...timestamps,
  },
  (table) => [
    check("materials_on_hand_nonnegative", sql`${table.onHand} >= 0`),
    check("materials_reserved_nonnegative", sql`${table.reserved} >= 0`),
    check("materials_reorder_level_nonnegative", sql`${table.reorderLevel} >= 0`),
    check("materials_waste_bp_range", sql`${table.wasteAllowanceBp} between 0 and 10000`),
    check("materials_avg_cost_nonnegative", sql`${table.avgCostSen} >= 0`),
    index("materials_category_idx").on(table.category),
  ],
);

export const designs = pgTable(
  "designs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ownerUserId: text("owner_user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    customerId: uuid("customer_id").references(() => customers.id, { onDelete: "set null" }),
    product: productEnum("product").notNull(),
    dimensionId: text("dimension_id").notNull(),
    name: text("name").notNull(),
    source: designSourceEnum("source").notNull(),
    document: jsonb("document").$type<Record<string, unknown>>().notNull(),
    thumbnailKey: text("thumbnail_key"),
    status: designStatusEnum("status").default("draft").notNull(),
    lockedReason: text("locked_reason"),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    version: integer("version").default(1).notNull(),
    ...timestamps,
  },
  (table) => [
    index("designs_owner_idx").on(table.ownerUserId),
    index("designs_customer_idx").on(table.customerId),
    index("designs_product_idx").on(table.product),
    index("designs_deleted_at_idx").on(table.deletedAt),
    check("designs_version_positive", sql`${table.version} >= 1`),
  ],
);

export const designVersions = pgTable(
  "design_versions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    designId: uuid("design_id")
      .notNull()
      .references(() => designs.id, { onDelete: "cascade" }),
    version: integer("version").notNull(),
    document: jsonb("document").$type<Record<string, unknown>>().notNull(),
    createdBy: text("created_by")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("design_versions_design_version_unique").on(table.designId, table.version),
    index("design_versions_created_by_idx").on(table.createdBy),
    check("design_versions_version_positive", sql`${table.version} >= 1`),
  ],
);

export const assets = pgTable(
  "assets",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ownerUserId: text("owner_user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    kind: assetKindEnum("kind").notNull(),
    blobKey: text("blob_key").notNull(),
    mime: text("mime").notNull(),
    bytes: integer("bytes").notNull(),
    sha256: text("sha256").notNull(),
    widthPx: integer("width_px"),
    heightPx: integer("height_px"),
    originalName: text("original_name"),
    ...timestamps,
  },
  (table) => [
    index("assets_owner_idx").on(table.ownerUserId),
    index("assets_kind_idx").on(table.kind),
    uniqueIndex("assets_blob_key_unique").on(table.blobKey),
    check("assets_bytes_nonnegative", sql`${table.bytes} >= 0`),
  ],
);

export const exports = pgTable(
  "exports",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    designId: uuid("design_id")
      .notNull()
      .references(() => designs.id, { onDelete: "cascade" }),
    designVersion: integer("design_version").notNull(),
    format: exportFormatEnum("format").notNull(),
    assetId: uuid("asset_id")
      .notNull()
      .references(() => assets.id, { onDelete: "restrict" }),
    dpi: integer("dpi").notNull(),
    includeCropMarks: boolean("include_crop_marks").default(false).notNull(),
    createdBy: text("created_by")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("exports_design_idx").on(table.designId),
    index("exports_asset_idx").on(table.assetId),
    index("exports_created_by_idx").on(table.createdBy),
    check("exports_dpi_positive", sql`${table.dpi} > 0`),
  ],
);

export const priceBookVersions = pgTable(
  "price_book_versions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    version: integer("version").notNull().unique(),
    effectiveFrom: timestamp("effective_from", { withTimezone: true }).notNull(),
    publishedBy: text("published_by")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    data: jsonb("data").$type<Record<string, unknown>>().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("price_book_versions_published_by_idx").on(table.publishedBy)],
);

export const paperStocks = pgTable(
  "paper_stocks",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    code: text("code").notNull().unique(),
    name: text("name").notNull(),
    kind: paperKindEnum("kind").notNull(),
    gsm: integer("gsm"),
    sheetWMm: integer("sheet_w_mm"),
    sheetHMm: integer("sheet_h_mm"),
    rollWMm: integer("roll_w_mm"),
    costPerSheetSen: integer("cost_per_sheet_sen"),
    costPerM2Sen: integer("cost_per_m2_sen"),
    materialId: uuid("material_id").references(() => materials.id, { onDelete: "set null" }),
    ...timestamps,
  },
  (table) => [
    index("paper_stocks_material_idx").on(table.materialId),
    check(
      "paper_stocks_costs_nonnegative",
      sql`${table.costPerSheetSen} >= 0 and ${table.costPerM2Sen} >= 0`,
    ),
    check(
      "paper_stocks_shape",
      sql`(${table.kind} = 'sheet' and ${table.sheetWMm} > 0 and ${table.sheetHMm} > 0) or (${table.kind} = 'roll' and ${table.rollWMm} > 0)`,
    ),
  ],
);

export const inkOptions = pgTable(
  "ink_options",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    code: text("code").notNull().unique(),
    colorsFront: integer("colors_front").notNull(),
    colorsBack: integer("colors_back").notNull(),
    ...timestamps,
  },
  (table) => [
    check(
      "ink_options_colors_range",
      sql`${table.colorsFront} between 0 and 8 and ${table.colorsBack} between 0 and 8 and ${table.colorsFront} + ${table.colorsBack} > 0`,
    ),
  ],
);

export const finishingOps = pgTable(
  "finishing_ops",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    code: text("code").notNull().unique(),
    name: text("name").notNull(),
    setupSen: integer("setup_sen").default(0).notNull(),
    perUnitSen: integer("per_unit_sen").default(0).notNull(),
    perSheetSen: integer("per_sheet_sen").default(0).notNull(),
    wastePctBp: integer("waste_pct_bp").default(0).notNull(),
    machineType: machineTypeEnum("machine_type"),
    minutesSetup: integer("minutes_setup").default(0).notNull(),
    unitsPerHour: integer("units_per_hour"),
    ...timestamps,
  },
  (table) => [
    check(
      "finishing_ops_costs_nonnegative",
      sql`${table.setupSen} >= 0 and ${table.perUnitSen} >= 0 and ${table.perSheetSen} >= 0`,
    ),
    check("finishing_ops_waste_bp_range", sql`${table.wastePctBp} between 0 and 10000`),
    check("finishing_ops_minutes_nonnegative", sql`${table.minutesSetup} >= 0`),
    check("finishing_ops_units_per_hour_positive", sql`${table.unitsPerHour} > 0`),
  ],
);

export const productRules = pgTable(
  "product_rules",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    product: productEnum("product").notNull().unique(),
    allowedStocks: jsonb("allowed_stocks").$type<string[]>().notNull(),
    allowedInkOptions: jsonb("allowed_ink_options").$type<string[]>().notNull(),
    allowedFinishing: jsonb("allowed_finishing").$type<string[]>().notNull(),
    minQty: integer("min_qty").notNull(),
    qtyStep: integer("qty_step").notNull(),
    digitalMaxSheets: integer("digital_max_sheets").notNull(),
    unitsPerCarton: integer("units_per_carton").notNull(),
    packagingMaterialId: uuid("packaging_material_id").references(() => materials.id, {
      onDelete: "set null",
    }),
    minChargeSen: integer("min_charge_sen").default(0).notNull(),
    markupBp: integer("markup_bp").default(0).notNull(),
    expressMultiplierBp: integer("express_multiplier_bp").default(10000).notNull(),
    ...timestamps,
  },
  (table) => [
    index("product_rules_packaging_material_idx").on(table.packagingMaterialId),
    check(
      "product_rules_quantities_positive",
      sql`${table.minQty} > 0 and ${table.qtyStep} > 0 and ${table.unitsPerCarton} > 0 and ${table.digitalMaxSheets} >= 0`,
    ),
    check(
      "product_rules_money_nonnegative",
      sql`${table.minChargeSen} >= 0 and ${table.markupBp} >= 0`,
    ),
    check("product_rules_express_at_least_standard", sql`${table.expressMultiplierBp} >= 10000`),
  ],
);

export const quotes = pgTable(
  "quotes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    number: text("number").notNull().unique(),
    customerId: uuid("customer_id")
      .notNull()
      .references(() => customers.id, { onDelete: "restrict" }),
    createdBy: text("created_by")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    source: quoteSourceEnum("source").notNull(),
    status: quoteStatusEnum("status").default("draft").notNull(),
    validUntil: date("valid_until", { mode: "string" }).notNull(),
    priceBookVersion: integer("price_book_version").references(() => priceBookVersions.version, {
      onDelete: "restrict",
    }),
    notes: text("notes"),
    subtotalSen: integer("subtotal_sen").default(0).notNull(),
    taxSen: integer("tax_sen").default(0).notNull(),
    totalSen: integer("total_sen").default(0).notNull(),
    taxRateBp: integer("tax_rate_bp").default(0).notNull(),
    sentAt: timestamp("sent_at", { withTimezone: true }),
    decidedAt: timestamp("decided_at", { withTimezone: true }),
    decidedBy: text("decided_by").references(() => user.id, { onDelete: "set null" }),
    decisionEvidenceAssetId: uuid("decision_evidence_asset_id").references(() => assets.id, {
      onDelete: "set null",
    }),
    version: integer("version").default(1).notNull(),
    ...timestamps,
  },
  (table) => [
    index("quotes_customer_idx").on(table.customerId),
    index("quotes_status_idx").on(table.status),
    index("quotes_created_by_idx").on(table.createdBy),
    index("quotes_decided_by_idx").on(table.decidedBy),
    index("quotes_decision_evidence_asset_idx").on(table.decisionEvidenceAssetId),
    index("quotes_price_book_version_idx").on(table.priceBookVersion),
    check(
      "quotes_money_nonnegative",
      sql`${table.subtotalSen} >= 0 and ${table.taxSen} >= 0 and ${table.totalSen} >= 0`,
    ),
    check("quotes_tax_rate_range", sql`${table.taxRateBp} between 0 and 10000`),
    check("quotes_version_positive", sql`${table.version} >= 1`),
  ],
);

export const quoteLines = pgTable(
  "quote_lines",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    quoteId: uuid("quote_id")
      .notNull()
      .references(() => quotes.id, { onDelete: "cascade" }),
    designId: uuid("design_id").references(() => designs.id, { onDelete: "set null" }),
    designVersion: integer("design_version"),
    description: text("description").notNull(),
    spec: jsonb("spec").$type<Record<string, unknown>>().notNull(),
    quantity: integer("quantity").notNull(),
    breakdown: jsonb("breakdown").$type<Record<string, unknown>>().notNull(),
    unitPriceSen: integer("unit_price_sen").notNull(),
    lineTotalSen: integer("line_total_sen").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("quote_lines_quote_idx").on(table.quoteId),
    index("quote_lines_design_idx").on(table.designId),
    check("quote_lines_quantity_positive", sql`${table.quantity} > 0`),
    check(
      "quote_lines_money_nonnegative",
      sql`${table.unitPriceSen} >= 0 and ${table.lineTotalSen} >= 0`,
    ),
  ],
);

export const jobs = pgTable(
  "jobs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    number: text("number").notNull().unique(),
    quoteId: uuid("quote_id").references(() => quotes.id, { onDelete: "set null" }),
    quoteLineId: uuid("quote_line_id").references(() => quoteLines.id, { onDelete: "set null" }),
    customerId: uuid("customer_id")
      .notNull()
      .references(() => customers.id, { onDelete: "restrict" }),
    poNumber: text("po_number"),
    status: jobStatusEnum("status").default("intake").notNull(),
    previousStatus: jobStatusEnum("previous_status"),
    priority: priorityEnum("priority").default("normal").notNull(),
    startDate: date("start_date", { mode: "string" }),
    dueDate: date("due_date", { mode: "string" }),
    productionNotes: text("production_notes"),
    ticket: jsonb("ticket").$type<Record<string, unknown>>().notNull(),
    designId: uuid("design_id").references(() => designs.id, { onDelete: "set null" }),
    approvedDesignVersion: integer("approved_design_version"),
    flags: text("flags")
      .array()
      .default(sql`'{}'::text[]`)
      .notNull(),
    holdReason: text("hold_reason"),
    cancelReason: text("cancel_reason"),
    version: integer("version").default(1).notNull(),
    ...timestamps,
  },
  (table) => [
    index("jobs_customer_idx").on(table.customerId),
    index("jobs_status_idx").on(table.status),
    index("jobs_due_date_idx").on(table.dueDate),
    index("jobs_design_idx").on(table.designId),
    index("jobs_quote_idx").on(table.quoteId),
    index("jobs_quote_line_idx").on(table.quoteLineId),
    check(
      "jobs_due_after_start",
      sql`${table.startDate} is null or ${table.dueDate} is null or ${table.dueDate} >= ${table.startDate}`,
    ),
    check("jobs_version_positive", sql`${table.version} >= 1`),
  ],
);

export const jobAssignments = pgTable(
  "job_assignments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    jobId: uuid("job_id")
      .notNull()
      .references(() => jobs.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    function: assignmentFunctionEnum("function").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("job_assignments_unique").on(table.jobId, table.userId, table.function),
    index("job_assignments_user_idx").on(table.userId),
  ],
);

export const jobEvents = pgTable(
  "job_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    jobId: uuid("job_id")
      .notNull()
      .references(() => jobs.id, { onDelete: "cascade" }),
    fromStatus: jobStatusEnum("from_status"),
    toStatus: jobStatusEnum("to_status").notNull(),
    actor: text("actor").references(() => user.id, { onDelete: "set null" }),
    note: text("note"),
    at: timestamp("at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("job_events_job_idx").on(table.jobId),
    index("job_events_actor_idx").on(table.actor),
  ],
);

export const stockMovements = pgTable(
  "stock_movements",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    materialId: uuid("material_id")
      .notNull()
      .references(() => materials.id, { onDelete: "restrict" }),
    kind: stockMovementKindEnum("kind").notNull(),
    qty: numeric("qty", { precision: 14, scale: 3 }).notNull(),
    jobId: uuid("job_id").references(() => jobs.id, { onDelete: "set null" }),
    unitCostSen: integer("unit_cost_sen"),
    reason: text("reason"),
    actor: text("actor").references(() => user.id, { onDelete: "set null" }),
    at: timestamp("at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("stock_movements_material_idx").on(table.materialId),
    index("stock_movements_job_idx").on(table.jobId),
    index("stock_movements_actor_idx").on(table.actor),
  ],
);

export const jobMaterials = pgTable(
  "job_materials",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    jobId: uuid("job_id")
      .notNull()
      .references(() => jobs.id, { onDelete: "cascade" }),
    materialId: uuid("material_id")
      .notNull()
      .references(() => materials.id, { onDelete: "restrict" }),
    estimatedQty: numeric("estimated_qty", { precision: 14, scale: 3 }).default("0").notNull(),
    reservedQty: numeric("reserved_qty", { precision: 14, scale: 3 }).default("0").notNull(),
    consumedQty: numeric("consumed_qty", { precision: 14, scale: 3 }).default("0").notNull(),
    wasteQty: numeric("waste_qty", { precision: 14, scale: 3 }).default("0").notNull(),
    ...timestamps,
  },
  (table) => [
    uniqueIndex("job_materials_unique").on(table.jobId, table.materialId),
    index("job_materials_material_idx").on(table.materialId),
    check(
      "job_materials_quantities_nonnegative",
      sql`${table.estimatedQty} >= 0 and ${table.reservedQty} >= 0 and ${table.consumedQty} >= 0 and ${table.wasteQty} >= 0`,
    ),
  ],
);

export const machines = pgTable(
  "machines",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    type: machineTypeEnum("type").notNull(),
    maxSheetWMm: integer("max_sheet_w_mm"),
    maxSheetHMm: integer("max_sheet_h_mm"),
    maxColors: integer("max_colors"),
    duplex: boolean("duplex").default(false).notNull(),
    sheetsPerHour: integer("sheets_per_hour"),
    makereadyMin: integer("makeready_min").default(0).notNull(),
    makereadySheets: integer("makeready_sheets").default(0).notNull(),
    runWasteBp: integer("run_waste_bp").default(0).notNull(),
    hourlyRateSen: integer("hourly_rate_sen").default(0).notNull(),
    status: machineStatusEnum("status").default("available").notNull(),
    impressionsTotal: bigint("impressions_total", { mode: "number" }).default(0).notNull(),
    serviceIntervalImpressions: bigint("service_interval_impressions", { mode: "number" }),
    ...timestamps,
  },
  (table) => [
    check(
      "machines_capacity_positive",
      sql`${table.maxSheetWMm} > 0 and ${table.maxSheetHMm} > 0 and ${table.maxColors} > 0 and ${table.sheetsPerHour} > 0`,
    ),
    check(
      "machines_setup_nonnegative",
      sql`${table.makereadyMin} >= 0 and ${table.makereadySheets} >= 0 and ${table.hourlyRateSen} >= 0 and ${table.impressionsTotal} >= 0`,
    ),
    check("machines_run_waste_bp_range", sql`${table.runWasteBp} between 0 and 10000`),
    check("machines_service_interval_positive", sql`${table.serviceIntervalImpressions} > 0`),
  ],
);

export const maintenanceWindows = pgTable(
  "maintenance_windows",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    machineId: uuid("machine_id")
      .notNull()
      .references(() => machines.id, { onDelete: "cascade" }),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
    reason: text("reason"),
    createdBy: text("created_by").references(() => user.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("maintenance_windows_machine_idx").on(table.machineId),
    index("maintenance_windows_created_by_idx").on(table.createdBy),
    check("maintenance_windows_ends_after_start", sql`${table.endsAt} > ${table.startsAt}`),
  ],
);

export const scheduleSlots = pgTable(
  "schedule_slots",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    jobId: uuid("job_id")
      .notNull()
      .references(() => jobs.id, { onDelete: "cascade" }),
    machineId: uuid("machine_id")
      .notNull()
      .references(() => machines.id, { onDelete: "restrict" }),
    operation: text("operation").notNull(),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
    status: slotStatusEnum("status").default("planned").notNull(),
    version: integer("version").default(1).notNull(),
    ...timestamps,
  },
  (table) => [
    index("schedule_slots_machine_idx").on(table.machineId),
    index("schedule_slots_job_idx").on(table.jobId),
    check("schedule_slots_ends_after_start", sql`${table.endsAt} > ${table.startsAt}`),
    check("schedule_slots_version_positive", sql`${table.version} >= 1`),
    // Overlap prevention is an EXCLUDE constraint added in a custom migration (needs btree_gist).
  ],
);

export const pressRuns = pgTable(
  "press_runs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    jobId: uuid("job_id")
      .notNull()
      .references(() => jobs.id, { onDelete: "cascade" }),
    machineId: uuid("machine_id")
      .notNull()
      .references(() => machines.id, { onDelete: "restrict" }),
    slotId: uuid("slot_id").references(() => scheduleSlots.id, { onDelete: "set null" }),
    operatorId: text("operator_id").references(() => user.id, { onDelete: "set null" }),
    startedAt: timestamp("started_at", { withTimezone: true }),
    endedAt: timestamp("ended_at", { withTimezone: true }),
    goodSheets: integer("good_sheets"),
    spoiledSheets: integer("spoiled_sheets"),
    makereadySheets: integer("makeready_sheets"),
    checks: jsonb("checks").$type<Record<string, unknown>[]>().default([]).notNull(),
    notes: text("notes"),
    ...timestamps,
  },
  (table) => [
    index("press_runs_job_idx").on(table.jobId),
    index("press_runs_machine_idx").on(table.machineId),
    index("press_runs_slot_idx").on(table.slotId),
    index("press_runs_operator_idx").on(table.operatorId),
    check(
      "press_runs_counts_nonnegative",
      sql`${table.goodSheets} >= 0 and ${table.spoiledSheets} >= 0 and ${table.makereadySheets} >= 0`,
    ),
    check(
      "press_runs_ends_after_start",
      sql`${table.endedAt} is null or (${table.startedAt} is not null and ${table.endedAt} >= ${table.startedAt})`,
    ),
  ],
);

export const finishingSteps = pgTable(
  "finishing_steps",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    jobId: uuid("job_id")
      .notNull()
      .references(() => jobs.id, { onDelete: "cascade" }),
    opCode: text("op_code").notNull(),
    sequence: integer("sequence").notNull(),
    status: finishingStatusEnum("status").default("pending").notNull(),
    operatorId: text("operator_id").references(() => user.id, { onDelete: "set null" }),
    qtyIn: integer("qty_in"),
    qtyOut: integer("qty_out"),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    ...timestamps,
  },
  (table) => [
    index("finishing_steps_job_idx").on(table.jobId),
    index("finishing_steps_operator_idx").on(table.operatorId),
    check(
      "finishing_steps_quantities_nonnegative",
      sql`${table.qtyIn} >= 0 and ${table.qtyOut} >= 0 and ${table.sequence} >= 0`,
    ),
    check("finishing_steps_out_le_in", sql`${table.qtyOut} <= ${table.qtyIn}`),
  ],
);

export const artworkFiles = pgTable(
  "artwork_files",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    jobId: uuid("job_id")
      .notNull()
      .references(() => jobs.id, { onDelete: "cascade" }),
    version: integer("version").notNull(),
    source: artworkSourceEnum("source").notNull(),
    assetId: uuid("asset_id")
      .notNull()
      .references(() => assets.id, { onDelete: "restrict" }),
    designVersion: integer("design_version"),
    preflightStatus: preflightStatusEnum("preflight_status").default("pending").notNull(),
    preflightReport: jsonb("preflight_report").$type<Record<string, unknown>>(),
    overrideBy: text("override_by").references(() => user.id, { onDelete: "set null" }),
    overrideReason: text("override_reason"),
    ...timestamps,
  },
  (table) => [
    uniqueIndex("artwork_files_job_version_unique").on(table.jobId, table.version),
    index("artwork_files_asset_idx").on(table.assetId),
    index("artwork_files_override_by_idx").on(table.overrideBy),
    check("artwork_files_version_positive", sql`${table.version} >= 1`),
    check(
      "artwork_files_override_has_reason",
      sql`${table.overrideBy} is null or length(trim(${table.overrideReason})) > 0`,
    ),
  ],
);

export const proofs = pgTable(
  "proofs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    jobId: uuid("job_id")
      .notNull()
      .references(() => jobs.id, { onDelete: "cascade" }),
    artworkFileId: uuid("artwork_file_id")
      .notNull()
      .references(() => artworkFiles.id, { onDelete: "cascade" }),
    number: integer("number").notNull(),
    kind: proofKindEnum("kind").notNull(),
    assetId: uuid("asset_id")
      .notNull()
      .references(() => assets.id, { onDelete: "restrict" }),
    status: proofStatusEnum("status").default("pending").notNull(),
    // Null for hard proofs (signed on paper); digital proofs always get a link token.
    tokenHash: bytea("token_hash"),
    tokenExpiresAt: timestamp("token_expires_at", { withTimezone: true }),
    decidedByUser: text("decided_by_user").references(() => user.id, { onDelete: "set null" }),
    decidedName: text("decided_name"),
    decidedIp: inet("decided_ip"),
    decidedAt: timestamp("decided_at", { withTimezone: true }),
    comment: text("comment"),
    evidenceAssetId: uuid("evidence_asset_id").references(() => assets.id, {
      onDelete: "set null",
    }),
    ...timestamps,
  },
  (table) => [
    index("proofs_job_idx").on(table.jobId),
    index("proofs_artwork_file_idx").on(table.artworkFileId),
    index("proofs_asset_idx").on(table.assetId),
    index("proofs_decided_by_user_idx").on(table.decidedByUser),
    index("proofs_evidence_asset_idx").on(table.evidenceAssetId),
    uniqueIndex("proofs_token_hash_unique").on(table.tokenHash),
    check("proofs_number_positive", sql`${table.number} >= 1`),
    check(
      "proofs_digital_has_token",
      sql`${table.kind} = 'hard' or (${table.tokenHash} is not null and ${table.tokenExpiresAt} is not null)`,
    ),
  ],
);

export const shipments = pgTable(
  "shipments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    jobId: uuid("job_id")
      .notNull()
      .references(() => jobs.id, { onDelete: "cascade" }),
    method: shipmentMethodEnum("method").notNull(),
    carrier: carrierEnum("carrier"),
    trackingNo: text("tracking_no"),
    packages: integer("packages").notNull(),
    weightKg: numeric("weight_kg", { precision: 10, scale: 3 }),
    dispatchedAt: timestamp("dispatched_at", { withTimezone: true }),
    deliveredAt: timestamp("delivered_at", { withTimezone: true }),
    receivedByName: text("received_by_name"),
    podAssetId: uuid("pod_asset_id").references(() => assets.id, { onDelete: "set null" }),
    ...timestamps,
  },
  (table) => [
    index("shipments_job_idx").on(table.jobId),
    index("shipments_pod_asset_idx").on(table.podAssetId),
    check("shipments_packages_positive", sql`${table.packages} > 0`),
    check("shipments_weight_nonnegative", sql`${table.weightKg} >= 0`),
    check(
      "shipments_courier_has_tracking",
      sql`${table.method} <> 'courier' or (${table.carrier} is not null and length(trim(${table.trackingNo})) > 0)`,
    ),
  ],
);

export const invoices = pgTable(
  "invoices",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    number: text("number").notNull().unique(),
    customerId: uuid("customer_id")
      .notNull()
      .references(() => customers.id, { onDelete: "restrict" }),
    jobId: uuid("job_id").references(() => jobs.id, { onDelete: "set null" }),
    quoteId: uuid("quote_id").references(() => quotes.id, { onDelete: "set null" }),
    status: invoiceStatusEnum("status").default("draft").notNull(),
    issuedAt: timestamp("issued_at", { withTimezone: true }),
    dueDate: date("due_date", { mode: "string" }),
    subtotalSen: integer("subtotal_sen").default(0).notNull(),
    taxRateBp: integer("tax_rate_bp").default(0).notNull(),
    taxSen: integer("tax_sen").default(0).notNull(),
    totalSen: integer("total_sen").default(0).notNull(),
    paidSen: integer("paid_sen").default(0).notNull(),
    voidReason: text("void_reason"),
    version: integer("version").default(1).notNull(),
    ...timestamps,
  },
  (table) => [
    index("invoices_customer_idx").on(table.customerId),
    index("invoices_status_idx").on(table.status),
    index("invoices_job_idx").on(table.jobId),
    index("invoices_quote_idx").on(table.quoteId),
    check(
      "invoices_money_nonnegative",
      sql`${table.subtotalSen} >= 0 and ${table.taxSen} >= 0 and ${table.totalSen} >= 0 and ${table.paidSen} >= 0`,
    ),
    check("invoices_paid_le_total", sql`${table.paidSen} <= ${table.totalSen}`),
    check("invoices_tax_rate_range", sql`${table.taxRateBp} between 0 and 10000`),
    check(
      "invoices_void_has_reason",
      sql`${table.status} <> 'void' or length(trim(${table.voidReason})) > 0`,
    ),
    check("invoices_version_positive", sql`${table.version} >= 1`),
  ],
);

export const invoiceLines = pgTable(
  "invoice_lines",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    invoiceId: uuid("invoice_id")
      .notNull()
      .references(() => invoices.id, { onDelete: "cascade" }),
    description: text("description").notNull(),
    quantity: integer("quantity").notNull(),
    unitPriceSen: integer("unit_price_sen").notNull(),
    lineTotalSen: integer("line_total_sen").notNull(),
    source: invoiceLineSourceEnum("source").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("invoice_lines_invoice_idx").on(table.invoiceId),
    check("invoice_lines_quantity_positive", sql`${table.quantity} > 0`),
    // Only adjustment lines (e.g. a discount) may carry a negative amount.
    check(
      "invoice_lines_money_sign",
      sql`${table.source} = 'adjustment' or (${table.unitPriceSen} >= 0 and ${table.lineTotalSen} >= 0)`,
    ),
  ],
);

export const payments = pgTable(
  "payments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    invoiceId: uuid("invoice_id")
      .notNull()
      .references(() => invoices.id, { onDelete: "restrict" }),
    amountSen: integer("amount_sen").notNull(),
    method: paymentMethodEnum("method").notNull(),
    reference: text("reference"),
    receivedAt: timestamp("received_at", { withTimezone: true }).notNull(),
    recordedBy: text("recorded_by")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    idempotencyKey: text("idempotency_key").notNull().unique(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("payments_invoice_idx").on(table.invoiceId),
    index("payments_recorded_by_idx").on(table.recordedBy),
    check("payments_amount_positive", sql`${table.amountSen} > 0`),
  ],
);

export const outbox = pgTable(
  "outbox",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    kind: text("kind").notNull(),
    payload: jsonb("payload").$type<Record<string, unknown>>().notNull(),
    status: outboxStatusEnum("status").default("pending").notNull(),
    attempts: integer("attempts").default(0).notNull(),
    nextAttemptAt: timestamp("next_attempt_at", { withTimezone: true }).defaultNow().notNull(),
    lastError: text("last_error"),
    ...timestamps,
  },
  (table) => [
    index("outbox_status_next_attempt_idx").on(table.status, table.nextAttemptAt),
    check("outbox_attempts_nonnegative", sql`${table.attempts} >= 0`),
  ],
);

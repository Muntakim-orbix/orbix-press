CREATE TYPE "public"."artwork_source" AS ENUM('studio', 'upload');--> statement-breakpoint
CREATE TYPE "public"."asset_kind" AS ENUM('upload', 'export', 'artwork', 'proof', 'imposition', 'thumbnail', 'delivery-note', 'invoice');--> statement-breakpoint
CREATE TYPE "public"."assignment_function" AS ENUM('sales_owner', 'prepress', 'operator', 'finishing', 'dispatch');--> statement-breakpoint
CREATE TYPE "public"."carrier" AS ENUM('Lalamove', 'PosLaju', 'GDEX', 'J&T', 'other');--> statement-breakpoint
CREATE TYPE "public"."design_source" AS ENUM('store', 'ai', 'blank', 'custom', 'template-copy');--> statement-breakpoint
CREATE TYPE "public"."design_status" AS ENUM('draft', 'locked');--> statement-breakpoint
CREATE TYPE "public"."export_format" AS ENUM('pdf', 'png');--> statement-breakpoint
CREATE TYPE "public"."finishing_status" AS ENUM('pending', 'in_progress', 'done', 'skipped');--> statement-breakpoint
CREATE TYPE "public"."invoice_line_source" AS ENUM('quote_line', 'extra', 'adjustment');--> statement-breakpoint
CREATE TYPE "public"."invoice_status" AS ENUM('draft', 'issued', 'paid', 'partially_paid', 'void');--> statement-breakpoint
CREATE TYPE "public"."job_status" AS ENUM('intake', 'prepress', 'proofing', 'plate_ready', 'scheduled', 'on_press', 'finishing', 'packing', 'dispatched', 'completed', 'on_hold', 'cancelled');--> statement-breakpoint
CREATE TYPE "public"."machine_status" AS ENUM('available', 'maintenance', 'down');--> statement-breakpoint
CREATE TYPE "public"."machine_type" AS ENUM('offset', 'digital', 'large_format', 'cutter', 'folder', 'binder', 'laminator', 'foil', 'uv');--> statement-breakpoint
CREATE TYPE "public"."material_category" AS ENUM('paper', 'media', 'ink', 'toner', 'plate', 'packaging', 'finishing');--> statement-breakpoint
CREATE TYPE "public"."material_unit" AS ENUM('sheet', 'm2', 'kg', 'ml', 'pcs', 'roll');--> statement-breakpoint
CREATE TYPE "public"."outbox_status" AS ENUM('pending', 'sending', 'sent', 'failed');--> statement-breakpoint
CREATE TYPE "public"."paper_kind" AS ENUM('sheet', 'roll');--> statement-breakpoint
CREATE TYPE "public"."payment_method" AS ENUM('FPX Corporate', 'DuitNow QR', 'Bank Transfer', 'Cheque', 'Cash');--> statement-breakpoint
CREATE TYPE "public"."preflight_status" AS ENUM('pending', 'pass', 'warn', 'fail');--> statement-breakpoint
CREATE TYPE "public"."priority" AS ENUM('normal', 'rush');--> statement-breakpoint
CREATE TYPE "public"."product" AS ENUM('visiting-card', 'brochure', 'calendar', 'banner');--> statement-breakpoint
CREATE TYPE "public"."proof_kind" AS ENUM('digital', 'hard');--> statement-breakpoint
CREATE TYPE "public"."proof_status" AS ENUM('pending', 'approved', 'changes_requested', 'superseded');--> statement-breakpoint
CREATE TYPE "public"."quote_source" AS ENUM('instant', 'sales');--> statement-breakpoint
CREATE TYPE "public"."quote_status" AS ENUM('draft', 'sent', 'accepted', 'rejected', 'expired', 'discarded', 'converted');--> statement-breakpoint
CREATE TYPE "public"."role" AS ENUM('customer', 'sales', 'prepress', 'production', 'finishing', 'dispatch', 'accounts', 'admin');--> statement-breakpoint
CREATE TYPE "public"."shipment_method" AS ENUM('pickup', 'own-delivery', 'courier');--> statement-breakpoint
CREATE TYPE "public"."slot_status" AS ENUM('planned', 'in_progress', 'done', 'cancelled');--> statement-breakpoint
CREATE TYPE "public"."stock_movement_kind" AS ENUM('receive', 'reserve', 'release', 'consume', 'waste', 'adjust');--> statement-breakpoint
CREATE TABLE "artwork_files" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"job_id" uuid NOT NULL,
	"version" integer NOT NULL,
	"source" "artwork_source" NOT NULL,
	"asset_id" uuid NOT NULL,
	"design_version" integer,
	"preflight_status" "preflight_status" DEFAULT 'pending' NOT NULL,
	"preflight_report" jsonb,
	"override_by" text,
	"override_reason" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "artwork_files_version_positive" CHECK ("artwork_files"."version" >= 1),
	CONSTRAINT "artwork_files_override_has_reason" CHECK ("artwork_files"."override_by" is null or length(trim("artwork_files"."override_reason")) > 0)
);
--> statement-breakpoint
CREATE TABLE "assets" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_user_id" text NOT NULL,
	"kind" "asset_kind" NOT NULL,
	"blob_key" text NOT NULL,
	"mime" text NOT NULL,
	"bytes" integer NOT NULL,
	"sha256" text NOT NULL,
	"width_px" integer,
	"height_px" integer,
	"original_name" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "assets_bytes_nonnegative" CHECK ("assets"."bytes" >= 0)
);
--> statement-breakpoint
CREATE TABLE "audit_log" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"actor_user_id" text,
	"action" text NOT NULL,
	"entity" text NOT NULL,
	"entity_id" text,
	"before" jsonb,
	"after" jsonb,
	"ip" "inet",
	"user_agent" text,
	"request_id" text,
	"at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "counters" (
	"key" text NOT NULL,
	"year" integer NOT NULL,
	"value" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "counters_key_year_pk" PRIMARY KEY("key","year"),
	CONSTRAINT "counters_value_nonnegative" CHECK ("counters"."value" >= 0)
);
--> statement-breakpoint
CREATE TABLE "customer_users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"customer_id" uuid NOT NULL,
	"user_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "customers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"company" text,
	"email" text NOT NULL,
	"phone" text,
	"billing_address" jsonb,
	"delivery_address" jsonb,
	"payment_terms_days" integer DEFAULT 30 NOT NULL,
	"notes" text,
	"deleted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "customers_payment_terms_nonnegative" CHECK ("customers"."payment_terms_days" >= 0)
);
--> statement-breakpoint
CREATE TABLE "design_versions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"design_id" uuid NOT NULL,
	"version" integer NOT NULL,
	"document" jsonb NOT NULL,
	"created_by" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "design_versions_version_positive" CHECK ("design_versions"."version" >= 1)
);
--> statement-breakpoint
CREATE TABLE "designs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_user_id" text NOT NULL,
	"customer_id" uuid,
	"product" "product" NOT NULL,
	"dimension_id" text NOT NULL,
	"name" text NOT NULL,
	"source" "design_source" NOT NULL,
	"document" jsonb NOT NULL,
	"thumbnail_key" text,
	"status" "design_status" DEFAULT 'draft' NOT NULL,
	"locked_reason" text,
	"deleted_at" timestamp with time zone,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "designs_version_positive" CHECK ("designs"."version" >= 1)
);
--> statement-breakpoint
CREATE TABLE "exports" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"design_id" uuid NOT NULL,
	"design_version" integer NOT NULL,
	"format" "export_format" NOT NULL,
	"asset_id" uuid NOT NULL,
	"dpi" integer NOT NULL,
	"include_crop_marks" boolean DEFAULT false NOT NULL,
	"created_by" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "exports_dpi_positive" CHECK ("exports"."dpi" > 0)
);
--> statement-breakpoint
CREATE TABLE "finishing_ops" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" text NOT NULL,
	"name" text NOT NULL,
	"setup_sen" integer DEFAULT 0 NOT NULL,
	"per_unit_sen" integer DEFAULT 0 NOT NULL,
	"per_sheet_sen" integer DEFAULT 0 NOT NULL,
	"waste_pct_bp" integer DEFAULT 0 NOT NULL,
	"machine_type" "machine_type",
	"minutes_setup" integer DEFAULT 0 NOT NULL,
	"units_per_hour" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "finishing_ops_code_unique" UNIQUE("code"),
	CONSTRAINT "finishing_ops_costs_nonnegative" CHECK ("finishing_ops"."setup_sen" >= 0 and "finishing_ops"."per_unit_sen" >= 0 and "finishing_ops"."per_sheet_sen" >= 0),
	CONSTRAINT "finishing_ops_waste_bp_range" CHECK ("finishing_ops"."waste_pct_bp" between 0 and 10000),
	CONSTRAINT "finishing_ops_minutes_nonnegative" CHECK ("finishing_ops"."minutes_setup" >= 0),
	CONSTRAINT "finishing_ops_units_per_hour_positive" CHECK ("finishing_ops"."units_per_hour" > 0)
);
--> statement-breakpoint
CREATE TABLE "finishing_steps" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"job_id" uuid NOT NULL,
	"op_code" text NOT NULL,
	"sequence" integer NOT NULL,
	"status" "finishing_status" DEFAULT 'pending' NOT NULL,
	"operator_id" text,
	"qty_in" integer,
	"qty_out" integer,
	"completed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "finishing_steps_quantities_nonnegative" CHECK ("finishing_steps"."qty_in" >= 0 and "finishing_steps"."qty_out" >= 0 and "finishing_steps"."sequence" >= 0),
	CONSTRAINT "finishing_steps_out_le_in" CHECK ("finishing_steps"."qty_out" <= "finishing_steps"."qty_in")
);
--> statement-breakpoint
CREATE TABLE "ink_options" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" text NOT NULL,
	"colors_front" integer NOT NULL,
	"colors_back" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ink_options_code_unique" UNIQUE("code"),
	CONSTRAINT "ink_options_colors_range" CHECK ("ink_options"."colors_front" between 0 and 8 and "ink_options"."colors_back" between 0 and 8 and "ink_options"."colors_front" + "ink_options"."colors_back" > 0)
);
--> statement-breakpoint
CREATE TABLE "invoice_lines" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"invoice_id" uuid NOT NULL,
	"description" text NOT NULL,
	"quantity" integer NOT NULL,
	"unit_price_sen" integer NOT NULL,
	"line_total_sen" integer NOT NULL,
	"source" "invoice_line_source" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "invoice_lines_quantity_positive" CHECK ("invoice_lines"."quantity" > 0),
	CONSTRAINT "invoice_lines_money_sign" CHECK ("invoice_lines"."source" = 'adjustment' or ("invoice_lines"."unit_price_sen" >= 0 and "invoice_lines"."line_total_sen" >= 0))
);
--> statement-breakpoint
CREATE TABLE "invoices" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"number" text NOT NULL,
	"customer_id" uuid NOT NULL,
	"job_id" uuid,
	"quote_id" uuid,
	"status" "invoice_status" DEFAULT 'draft' NOT NULL,
	"issued_at" timestamp with time zone,
	"due_date" date,
	"subtotal_sen" integer DEFAULT 0 NOT NULL,
	"tax_rate_bp" integer DEFAULT 0 NOT NULL,
	"tax_sen" integer DEFAULT 0 NOT NULL,
	"total_sen" integer DEFAULT 0 NOT NULL,
	"paid_sen" integer DEFAULT 0 NOT NULL,
	"void_reason" text,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "invoices_number_unique" UNIQUE("number"),
	CONSTRAINT "invoices_money_nonnegative" CHECK ("invoices"."subtotal_sen" >= 0 and "invoices"."tax_sen" >= 0 and "invoices"."total_sen" >= 0 and "invoices"."paid_sen" >= 0),
	CONSTRAINT "invoices_paid_le_total" CHECK ("invoices"."paid_sen" <= "invoices"."total_sen"),
	CONSTRAINT "invoices_tax_rate_range" CHECK ("invoices"."tax_rate_bp" between 0 and 10000),
	CONSTRAINT "invoices_void_has_reason" CHECK ("invoices"."status" <> 'void' or length(trim("invoices"."void_reason")) > 0),
	CONSTRAINT "invoices_version_positive" CHECK ("invoices"."version" >= 1)
);
--> statement-breakpoint
CREATE TABLE "job_assignments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"job_id" uuid NOT NULL,
	"user_id" text NOT NULL,
	"function" "assignment_function" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "job_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"job_id" uuid NOT NULL,
	"from_status" "job_status",
	"to_status" "job_status" NOT NULL,
	"actor" text,
	"note" text,
	"at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "job_materials" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"job_id" uuid NOT NULL,
	"material_id" uuid NOT NULL,
	"estimated_qty" numeric(14, 3) DEFAULT '0' NOT NULL,
	"reserved_qty" numeric(14, 3) DEFAULT '0' NOT NULL,
	"consumed_qty" numeric(14, 3) DEFAULT '0' NOT NULL,
	"waste_qty" numeric(14, 3) DEFAULT '0' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "job_materials_quantities_nonnegative" CHECK ("job_materials"."estimated_qty" >= 0 and "job_materials"."reserved_qty" >= 0 and "job_materials"."consumed_qty" >= 0 and "job_materials"."waste_qty" >= 0)
);
--> statement-breakpoint
CREATE TABLE "jobs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"number" text NOT NULL,
	"quote_id" uuid,
	"quote_line_id" uuid,
	"customer_id" uuid NOT NULL,
	"po_number" text,
	"status" "job_status" DEFAULT 'intake' NOT NULL,
	"previous_status" "job_status",
	"priority" "priority" DEFAULT 'normal' NOT NULL,
	"start_date" date,
	"due_date" date,
	"production_notes" text,
	"ticket" jsonb NOT NULL,
	"design_id" uuid,
	"approved_design_version" integer,
	"flags" text[] DEFAULT '{}'::text[] NOT NULL,
	"hold_reason" text,
	"cancel_reason" text,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "jobs_number_unique" UNIQUE("number"),
	CONSTRAINT "jobs_due_after_start" CHECK ("jobs"."start_date" is null or "jobs"."due_date" is null or "jobs"."due_date" >= "jobs"."start_date"),
	CONSTRAINT "jobs_version_positive" CHECK ("jobs"."version" >= 1)
);
--> statement-breakpoint
CREATE TABLE "machines" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"type" "machine_type" NOT NULL,
	"max_sheet_w_mm" integer,
	"max_sheet_h_mm" integer,
	"max_colors" integer,
	"duplex" boolean DEFAULT false NOT NULL,
	"sheets_per_hour" integer,
	"makeready_min" integer DEFAULT 0 NOT NULL,
	"makeready_sheets" integer DEFAULT 0 NOT NULL,
	"run_waste_bp" integer DEFAULT 0 NOT NULL,
	"hourly_rate_sen" integer DEFAULT 0 NOT NULL,
	"status" "machine_status" DEFAULT 'available' NOT NULL,
	"impressions_total" bigint DEFAULT 0 NOT NULL,
	"service_interval_impressions" bigint,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "machines_capacity_positive" CHECK ("machines"."max_sheet_w_mm" > 0 and "machines"."max_sheet_h_mm" > 0 and "machines"."max_colors" > 0 and "machines"."sheets_per_hour" > 0),
	CONSTRAINT "machines_setup_nonnegative" CHECK ("machines"."makeready_min" >= 0 and "machines"."makeready_sheets" >= 0 and "machines"."hourly_rate_sen" >= 0 and "machines"."impressions_total" >= 0),
	CONSTRAINT "machines_run_waste_bp_range" CHECK ("machines"."run_waste_bp" between 0 and 10000),
	CONSTRAINT "machines_service_interval_positive" CHECK ("machines"."service_interval_impressions" > 0)
);
--> statement-breakpoint
CREATE TABLE "maintenance_windows" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"machine_id" uuid NOT NULL,
	"starts_at" timestamp with time zone NOT NULL,
	"ends_at" timestamp with time zone NOT NULL,
	"reason" text,
	"created_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "maintenance_windows_ends_after_start" CHECK ("maintenance_windows"."ends_at" > "maintenance_windows"."starts_at")
);
--> statement-breakpoint
CREATE TABLE "materials" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"sku" text NOT NULL,
	"name" text NOT NULL,
	"category" "material_category" NOT NULL,
	"unit" "material_unit" NOT NULL,
	"on_hand" numeric(14, 3) DEFAULT '0' NOT NULL,
	"reserved" numeric(14, 3) DEFAULT '0' NOT NULL,
	"reorder_level" numeric(14, 3) DEFAULT '0' NOT NULL,
	"waste_allowance_bp" integer DEFAULT 0 NOT NULL,
	"avg_cost_sen" integer DEFAULT 0 NOT NULL,
	"location" text,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "materials_sku_unique" UNIQUE("sku"),
	CONSTRAINT "materials_on_hand_nonnegative" CHECK ("materials"."on_hand" >= 0),
	CONSTRAINT "materials_reserved_nonnegative" CHECK ("materials"."reserved" >= 0),
	CONSTRAINT "materials_reorder_level_nonnegative" CHECK ("materials"."reorder_level" >= 0),
	CONSTRAINT "materials_waste_bp_range" CHECK ("materials"."waste_allowance_bp" between 0 and 10000),
	CONSTRAINT "materials_avg_cost_nonnegative" CHECK ("materials"."avg_cost_sen" >= 0)
);
--> statement-breakpoint
CREATE TABLE "outbox" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"kind" text NOT NULL,
	"payload" jsonb NOT NULL,
	"status" "outbox_status" DEFAULT 'pending' NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"next_attempt_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_error" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "outbox_attempts_nonnegative" CHECK ("outbox"."attempts" >= 0)
);
--> statement-breakpoint
CREATE TABLE "paper_stocks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" text NOT NULL,
	"name" text NOT NULL,
	"kind" "paper_kind" NOT NULL,
	"gsm" integer,
	"sheet_w_mm" integer,
	"sheet_h_mm" integer,
	"roll_w_mm" integer,
	"cost_per_sheet_sen" integer,
	"cost_per_m2_sen" integer,
	"material_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "paper_stocks_code_unique" UNIQUE("code"),
	CONSTRAINT "paper_stocks_costs_nonnegative" CHECK ("paper_stocks"."cost_per_sheet_sen" >= 0 and "paper_stocks"."cost_per_m2_sen" >= 0),
	CONSTRAINT "paper_stocks_shape" CHECK (("paper_stocks"."kind" = 'sheet' and "paper_stocks"."sheet_w_mm" > 0 and "paper_stocks"."sheet_h_mm" > 0) or ("paper_stocks"."kind" = 'roll' and "paper_stocks"."roll_w_mm" > 0))
);
--> statement-breakpoint
CREATE TABLE "payments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"invoice_id" uuid NOT NULL,
	"amount_sen" integer NOT NULL,
	"method" "payment_method" NOT NULL,
	"reference" text,
	"received_at" timestamp with time zone NOT NULL,
	"recorded_by" text NOT NULL,
	"idempotency_key" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "payments_idempotency_key_unique" UNIQUE("idempotency_key"),
	CONSTRAINT "payments_amount_positive" CHECK ("payments"."amount_sen" > 0)
);
--> statement-breakpoint
CREATE TABLE "press_runs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"job_id" uuid NOT NULL,
	"machine_id" uuid NOT NULL,
	"slot_id" uuid,
	"operator_id" text,
	"started_at" timestamp with time zone,
	"ended_at" timestamp with time zone,
	"good_sheets" integer,
	"spoiled_sheets" integer,
	"makeready_sheets" integer,
	"checks" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "press_runs_counts_nonnegative" CHECK ("press_runs"."good_sheets" >= 0 and "press_runs"."spoiled_sheets" >= 0 and "press_runs"."makeready_sheets" >= 0),
	CONSTRAINT "press_runs_ends_after_start" CHECK ("press_runs"."ended_at" is null or ("press_runs"."started_at" is not null and "press_runs"."ended_at" >= "press_runs"."started_at"))
);
--> statement-breakpoint
CREATE TABLE "price_book_versions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"version" integer NOT NULL,
	"effective_from" timestamp with time zone NOT NULL,
	"published_by" text NOT NULL,
	"data" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "price_book_versions_version_unique" UNIQUE("version")
);
--> statement-breakpoint
CREATE TABLE "product_rules" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"product" "product" NOT NULL,
	"allowed_stocks" jsonb NOT NULL,
	"allowed_ink_options" jsonb NOT NULL,
	"allowed_finishing" jsonb NOT NULL,
	"min_qty" integer NOT NULL,
	"qty_step" integer NOT NULL,
	"digital_max_sheets" integer NOT NULL,
	"units_per_carton" integer NOT NULL,
	"packaging_material_id" uuid,
	"min_charge_sen" integer DEFAULT 0 NOT NULL,
	"markup_bp" integer DEFAULT 0 NOT NULL,
	"express_multiplier_bp" integer DEFAULT 10000 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "product_rules_product_unique" UNIQUE("product"),
	CONSTRAINT "product_rules_quantities_positive" CHECK ("product_rules"."min_qty" > 0 and "product_rules"."qty_step" > 0 and "product_rules"."units_per_carton" > 0 and "product_rules"."digital_max_sheets" >= 0),
	CONSTRAINT "product_rules_money_nonnegative" CHECK ("product_rules"."min_charge_sen" >= 0 and "product_rules"."markup_bp" >= 0),
	CONSTRAINT "product_rules_express_at_least_standard" CHECK ("product_rules"."express_multiplier_bp" >= 10000)
);
--> statement-breakpoint
CREATE TABLE "proofs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"job_id" uuid NOT NULL,
	"artwork_file_id" uuid NOT NULL,
	"number" integer NOT NULL,
	"kind" "proof_kind" NOT NULL,
	"asset_id" uuid NOT NULL,
	"status" "proof_status" DEFAULT 'pending' NOT NULL,
	"token_hash" "bytea",
	"token_expires_at" timestamp with time zone,
	"decided_by_user" text,
	"decided_name" text,
	"decided_ip" "inet",
	"decided_at" timestamp with time zone,
	"comment" text,
	"evidence_asset_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "proofs_number_positive" CHECK ("proofs"."number" >= 1),
	CONSTRAINT "proofs_digital_has_token" CHECK ("proofs"."kind" = 'hard' or ("proofs"."token_hash" is not null and "proofs"."token_expires_at" is not null))
);
--> statement-breakpoint
CREATE TABLE "quote_lines" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"quote_id" uuid NOT NULL,
	"design_id" uuid,
	"design_version" integer,
	"description" text NOT NULL,
	"spec" jsonb NOT NULL,
	"quantity" integer NOT NULL,
	"breakdown" jsonb NOT NULL,
	"unit_price_sen" integer NOT NULL,
	"line_total_sen" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "quote_lines_quantity_positive" CHECK ("quote_lines"."quantity" > 0),
	CONSTRAINT "quote_lines_money_nonnegative" CHECK ("quote_lines"."unit_price_sen" >= 0 and "quote_lines"."line_total_sen" >= 0)
);
--> statement-breakpoint
CREATE TABLE "quotes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"number" text NOT NULL,
	"customer_id" uuid NOT NULL,
	"created_by" text NOT NULL,
	"source" "quote_source" NOT NULL,
	"status" "quote_status" DEFAULT 'draft' NOT NULL,
	"valid_until" date NOT NULL,
	"price_book_version" integer,
	"notes" text,
	"subtotal_sen" integer DEFAULT 0 NOT NULL,
	"tax_sen" integer DEFAULT 0 NOT NULL,
	"total_sen" integer DEFAULT 0 NOT NULL,
	"tax_rate_bp" integer DEFAULT 0 NOT NULL,
	"sent_at" timestamp with time zone,
	"decided_at" timestamp with time zone,
	"decided_by" text,
	"decision_evidence_asset_id" uuid,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "quotes_number_unique" UNIQUE("number"),
	CONSTRAINT "quotes_money_nonnegative" CHECK ("quotes"."subtotal_sen" >= 0 and "quotes"."tax_sen" >= 0 and "quotes"."total_sen" >= 0),
	CONSTRAINT "quotes_tax_rate_range" CHECK ("quotes"."tax_rate_bp" between 0 and 10000),
	CONSTRAINT "quotes_version_positive" CHECK ("quotes"."version" >= 1)
);
--> statement-breakpoint
CREATE TABLE "schedule_slots" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"job_id" uuid NOT NULL,
	"machine_id" uuid NOT NULL,
	"operation" text NOT NULL,
	"starts_at" timestamp with time zone NOT NULL,
	"ends_at" timestamp with time zone NOT NULL,
	"status" "slot_status" DEFAULT 'planned' NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "schedule_slots_ends_after_start" CHECK ("schedule_slots"."ends_at" > "schedule_slots"."starts_at"),
	CONSTRAINT "schedule_slots_version_positive" CHECK ("schedule_slots"."version" >= 1)
);
--> statement-breakpoint
CREATE TABLE "settings" (
	"key" text PRIMARY KEY NOT NULL,
	"value" jsonb NOT NULL,
	"updated_by" text,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "shipments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"job_id" uuid NOT NULL,
	"method" "shipment_method" NOT NULL,
	"carrier" "carrier",
	"tracking_no" text,
	"packages" integer NOT NULL,
	"weight_kg" numeric(10, 3),
	"dispatched_at" timestamp with time zone,
	"delivered_at" timestamp with time zone,
	"received_by_name" text,
	"pod_asset_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "shipments_packages_positive" CHECK ("shipments"."packages" > 0),
	CONSTRAINT "shipments_weight_nonnegative" CHECK ("shipments"."weight_kg" >= 0),
	CONSTRAINT "shipments_courier_has_tracking" CHECK ("shipments"."method" <> 'courier' or ("shipments"."carrier" is not null and length(trim("shipments"."tracking_no")) > 0))
);
--> statement-breakpoint
CREATE TABLE "stock_movements" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"material_id" uuid NOT NULL,
	"kind" "stock_movement_kind" NOT NULL,
	"qty" numeric(14, 3) NOT NULL,
	"job_id" uuid,
	"unit_cost_sen" integer,
	"reason" text,
	"actor" text,
	"at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "user_roles" (
	"user_id" text NOT NULL,
	"role" "role" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "user_roles_user_id_role_pk" PRIMARY KEY("user_id","role")
);
--> statement-breakpoint
CREATE TABLE "account" (
	"id" text PRIMARY KEY NOT NULL,
	"account_id" text NOT NULL,
	"provider_id" text NOT NULL,
	"user_id" text NOT NULL,
	"access_token" text,
	"refresh_token" text,
	"id_token" text,
	"access_token_expires_at" timestamp with time zone,
	"refresh_token_expires_at" timestamp with time zone,
	"scope" text,
	"password" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "rate_limit" (
	"id" text PRIMARY KEY NOT NULL,
	"key" text NOT NULL,
	"count" integer NOT NULL,
	"last_request" bigint NOT NULL,
	CONSTRAINT "rate_limit_key_unique" UNIQUE("key")
);
--> statement-breakpoint
CREATE TABLE "session" (
	"id" text PRIMARY KEY NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"token" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"ip_address" text,
	"user_agent" text,
	"user_id" text NOT NULL,
	CONSTRAINT "session_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE TABLE "user" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"email_verified" boolean DEFAULT false NOT NULL,
	"image" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "user_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "verification" (
	"id" text PRIMARY KEY NOT NULL,
	"identifier" text NOT NULL,
	"value" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "artwork_files" ADD CONSTRAINT "artwork_files_job_id_jobs_id_fk" FOREIGN KEY ("job_id") REFERENCES "public"."jobs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "artwork_files" ADD CONSTRAINT "artwork_files_asset_id_assets_id_fk" FOREIGN KEY ("asset_id") REFERENCES "public"."assets"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "artwork_files" ADD CONSTRAINT "artwork_files_override_by_user_id_fk" FOREIGN KEY ("override_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "assets" ADD CONSTRAINT "assets_owner_user_id_user_id_fk" FOREIGN KEY ("owner_user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "audit_log" ADD CONSTRAINT "audit_log_actor_user_id_user_id_fk" FOREIGN KEY ("actor_user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "customer_users" ADD CONSTRAINT "customer_users_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "customer_users" ADD CONSTRAINT "customer_users_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "design_versions" ADD CONSTRAINT "design_versions_design_id_designs_id_fk" FOREIGN KEY ("design_id") REFERENCES "public"."designs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "design_versions" ADD CONSTRAINT "design_versions_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "designs" ADD CONSTRAINT "designs_owner_user_id_user_id_fk" FOREIGN KEY ("owner_user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "designs" ADD CONSTRAINT "designs_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exports" ADD CONSTRAINT "exports_design_id_designs_id_fk" FOREIGN KEY ("design_id") REFERENCES "public"."designs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exports" ADD CONSTRAINT "exports_asset_id_assets_id_fk" FOREIGN KEY ("asset_id") REFERENCES "public"."assets"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exports" ADD CONSTRAINT "exports_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finishing_steps" ADD CONSTRAINT "finishing_steps_job_id_jobs_id_fk" FOREIGN KEY ("job_id") REFERENCES "public"."jobs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finishing_steps" ADD CONSTRAINT "finishing_steps_operator_id_user_id_fk" FOREIGN KEY ("operator_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invoice_lines" ADD CONSTRAINT "invoice_lines_invoice_id_invoices_id_fk" FOREIGN KEY ("invoice_id") REFERENCES "public"."invoices"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invoices" ADD CONSTRAINT "invoices_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invoices" ADD CONSTRAINT "invoices_job_id_jobs_id_fk" FOREIGN KEY ("job_id") REFERENCES "public"."jobs"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invoices" ADD CONSTRAINT "invoices_quote_id_quotes_id_fk" FOREIGN KEY ("quote_id") REFERENCES "public"."quotes"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "job_assignments" ADD CONSTRAINT "job_assignments_job_id_jobs_id_fk" FOREIGN KEY ("job_id") REFERENCES "public"."jobs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "job_assignments" ADD CONSTRAINT "job_assignments_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "job_events" ADD CONSTRAINT "job_events_job_id_jobs_id_fk" FOREIGN KEY ("job_id") REFERENCES "public"."jobs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "job_events" ADD CONSTRAINT "job_events_actor_user_id_fk" FOREIGN KEY ("actor") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "job_materials" ADD CONSTRAINT "job_materials_job_id_jobs_id_fk" FOREIGN KEY ("job_id") REFERENCES "public"."jobs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "job_materials" ADD CONSTRAINT "job_materials_material_id_materials_id_fk" FOREIGN KEY ("material_id") REFERENCES "public"."materials"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "jobs" ADD CONSTRAINT "jobs_quote_id_quotes_id_fk" FOREIGN KEY ("quote_id") REFERENCES "public"."quotes"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "jobs" ADD CONSTRAINT "jobs_quote_line_id_quote_lines_id_fk" FOREIGN KEY ("quote_line_id") REFERENCES "public"."quote_lines"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "jobs" ADD CONSTRAINT "jobs_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "jobs" ADD CONSTRAINT "jobs_design_id_designs_id_fk" FOREIGN KEY ("design_id") REFERENCES "public"."designs"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "maintenance_windows" ADD CONSTRAINT "maintenance_windows_machine_id_machines_id_fk" FOREIGN KEY ("machine_id") REFERENCES "public"."machines"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "maintenance_windows" ADD CONSTRAINT "maintenance_windows_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "paper_stocks" ADD CONSTRAINT "paper_stocks_material_id_materials_id_fk" FOREIGN KEY ("material_id") REFERENCES "public"."materials"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_invoice_id_invoices_id_fk" FOREIGN KEY ("invoice_id") REFERENCES "public"."invoices"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_recorded_by_user_id_fk" FOREIGN KEY ("recorded_by") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "press_runs" ADD CONSTRAINT "press_runs_job_id_jobs_id_fk" FOREIGN KEY ("job_id") REFERENCES "public"."jobs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "press_runs" ADD CONSTRAINT "press_runs_machine_id_machines_id_fk" FOREIGN KEY ("machine_id") REFERENCES "public"."machines"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "press_runs" ADD CONSTRAINT "press_runs_slot_id_schedule_slots_id_fk" FOREIGN KEY ("slot_id") REFERENCES "public"."schedule_slots"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "press_runs" ADD CONSTRAINT "press_runs_operator_id_user_id_fk" FOREIGN KEY ("operator_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "price_book_versions" ADD CONSTRAINT "price_book_versions_published_by_user_id_fk" FOREIGN KEY ("published_by") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "product_rules" ADD CONSTRAINT "product_rules_packaging_material_id_materials_id_fk" FOREIGN KEY ("packaging_material_id") REFERENCES "public"."materials"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "proofs" ADD CONSTRAINT "proofs_job_id_jobs_id_fk" FOREIGN KEY ("job_id") REFERENCES "public"."jobs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "proofs" ADD CONSTRAINT "proofs_artwork_file_id_artwork_files_id_fk" FOREIGN KEY ("artwork_file_id") REFERENCES "public"."artwork_files"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "proofs" ADD CONSTRAINT "proofs_asset_id_assets_id_fk" FOREIGN KEY ("asset_id") REFERENCES "public"."assets"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "proofs" ADD CONSTRAINT "proofs_decided_by_user_user_id_fk" FOREIGN KEY ("decided_by_user") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "proofs" ADD CONSTRAINT "proofs_evidence_asset_id_assets_id_fk" FOREIGN KEY ("evidence_asset_id") REFERENCES "public"."assets"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quote_lines" ADD CONSTRAINT "quote_lines_quote_id_quotes_id_fk" FOREIGN KEY ("quote_id") REFERENCES "public"."quotes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quote_lines" ADD CONSTRAINT "quote_lines_design_id_designs_id_fk" FOREIGN KEY ("design_id") REFERENCES "public"."designs"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quotes" ADD CONSTRAINT "quotes_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quotes" ADD CONSTRAINT "quotes_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quotes" ADD CONSTRAINT "quotes_price_book_version_price_book_versions_version_fk" FOREIGN KEY ("price_book_version") REFERENCES "public"."price_book_versions"("version") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quotes" ADD CONSTRAINT "quotes_decided_by_user_id_fk" FOREIGN KEY ("decided_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quotes" ADD CONSTRAINT "quotes_decision_evidence_asset_id_assets_id_fk" FOREIGN KEY ("decision_evidence_asset_id") REFERENCES "public"."assets"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "schedule_slots" ADD CONSTRAINT "schedule_slots_job_id_jobs_id_fk" FOREIGN KEY ("job_id") REFERENCES "public"."jobs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "schedule_slots" ADD CONSTRAINT "schedule_slots_machine_id_machines_id_fk" FOREIGN KEY ("machine_id") REFERENCES "public"."machines"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "settings" ADD CONSTRAINT "settings_updated_by_user_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "shipments" ADD CONSTRAINT "shipments_job_id_jobs_id_fk" FOREIGN KEY ("job_id") REFERENCES "public"."jobs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "shipments" ADD CONSTRAINT "shipments_pod_asset_id_assets_id_fk" FOREIGN KEY ("pod_asset_id") REFERENCES "public"."assets"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stock_movements" ADD CONSTRAINT "stock_movements_material_id_materials_id_fk" FOREIGN KEY ("material_id") REFERENCES "public"."materials"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stock_movements" ADD CONSTRAINT "stock_movements_job_id_jobs_id_fk" FOREIGN KEY ("job_id") REFERENCES "public"."jobs"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stock_movements" ADD CONSTRAINT "stock_movements_actor_user_id_fk" FOREIGN KEY ("actor") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_roles" ADD CONSTRAINT "user_roles_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "account" ADD CONSTRAINT "account_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "session" ADD CONSTRAINT "session_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "artwork_files_job_version_unique" ON "artwork_files" USING btree ("job_id","version");--> statement-breakpoint
CREATE INDEX "artwork_files_asset_idx" ON "artwork_files" USING btree ("asset_id");--> statement-breakpoint
CREATE INDEX "artwork_files_override_by_idx" ON "artwork_files" USING btree ("override_by");--> statement-breakpoint
CREATE INDEX "assets_owner_idx" ON "assets" USING btree ("owner_user_id");--> statement-breakpoint
CREATE INDEX "assets_kind_idx" ON "assets" USING btree ("kind");--> statement-breakpoint
CREATE UNIQUE INDEX "assets_blob_key_unique" ON "assets" USING btree ("blob_key");--> statement-breakpoint
CREATE INDEX "audit_log_entity_idx" ON "audit_log" USING btree ("entity","entity_id");--> statement-breakpoint
CREATE INDEX "audit_log_at_idx" ON "audit_log" USING btree ("at");--> statement-breakpoint
CREATE INDEX "audit_log_actor_idx" ON "audit_log" USING btree ("actor_user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "customer_users_user_id_unique" ON "customer_users" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "customer_users_customer_idx" ON "customer_users" USING btree ("customer_id");--> statement-breakpoint
CREATE INDEX "customers_email_idx" ON "customers" USING btree ("email");--> statement-breakpoint
CREATE INDEX "customers_deleted_at_idx" ON "customers" USING btree ("deleted_at");--> statement-breakpoint
CREATE UNIQUE INDEX "design_versions_design_version_unique" ON "design_versions" USING btree ("design_id","version");--> statement-breakpoint
CREATE INDEX "design_versions_created_by_idx" ON "design_versions" USING btree ("created_by");--> statement-breakpoint
CREATE INDEX "designs_owner_idx" ON "designs" USING btree ("owner_user_id");--> statement-breakpoint
CREATE INDEX "designs_customer_idx" ON "designs" USING btree ("customer_id");--> statement-breakpoint
CREATE INDEX "designs_product_idx" ON "designs" USING btree ("product");--> statement-breakpoint
CREATE INDEX "designs_deleted_at_idx" ON "designs" USING btree ("deleted_at");--> statement-breakpoint
CREATE INDEX "exports_design_idx" ON "exports" USING btree ("design_id");--> statement-breakpoint
CREATE INDEX "exports_asset_idx" ON "exports" USING btree ("asset_id");--> statement-breakpoint
CREATE INDEX "exports_created_by_idx" ON "exports" USING btree ("created_by");--> statement-breakpoint
CREATE INDEX "finishing_steps_job_idx" ON "finishing_steps" USING btree ("job_id");--> statement-breakpoint
CREATE INDEX "finishing_steps_operator_idx" ON "finishing_steps" USING btree ("operator_id");--> statement-breakpoint
CREATE INDEX "invoice_lines_invoice_idx" ON "invoice_lines" USING btree ("invoice_id");--> statement-breakpoint
CREATE INDEX "invoices_customer_idx" ON "invoices" USING btree ("customer_id");--> statement-breakpoint
CREATE INDEX "invoices_status_idx" ON "invoices" USING btree ("status");--> statement-breakpoint
CREATE INDEX "invoices_job_idx" ON "invoices" USING btree ("job_id");--> statement-breakpoint
CREATE INDEX "invoices_quote_idx" ON "invoices" USING btree ("quote_id");--> statement-breakpoint
CREATE UNIQUE INDEX "job_assignments_unique" ON "job_assignments" USING btree ("job_id","user_id","function");--> statement-breakpoint
CREATE INDEX "job_assignments_user_idx" ON "job_assignments" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "job_events_job_idx" ON "job_events" USING btree ("job_id");--> statement-breakpoint
CREATE INDEX "job_events_actor_idx" ON "job_events" USING btree ("actor");--> statement-breakpoint
CREATE UNIQUE INDEX "job_materials_unique" ON "job_materials" USING btree ("job_id","material_id");--> statement-breakpoint
CREATE INDEX "job_materials_material_idx" ON "job_materials" USING btree ("material_id");--> statement-breakpoint
CREATE INDEX "jobs_customer_idx" ON "jobs" USING btree ("customer_id");--> statement-breakpoint
CREATE INDEX "jobs_status_idx" ON "jobs" USING btree ("status");--> statement-breakpoint
CREATE INDEX "jobs_due_date_idx" ON "jobs" USING btree ("due_date");--> statement-breakpoint
CREATE INDEX "jobs_design_idx" ON "jobs" USING btree ("design_id");--> statement-breakpoint
CREATE INDEX "jobs_quote_idx" ON "jobs" USING btree ("quote_id");--> statement-breakpoint
CREATE INDEX "jobs_quote_line_idx" ON "jobs" USING btree ("quote_line_id");--> statement-breakpoint
CREATE INDEX "maintenance_windows_machine_idx" ON "maintenance_windows" USING btree ("machine_id");--> statement-breakpoint
CREATE INDEX "maintenance_windows_created_by_idx" ON "maintenance_windows" USING btree ("created_by");--> statement-breakpoint
CREATE INDEX "materials_category_idx" ON "materials" USING btree ("category");--> statement-breakpoint
CREATE INDEX "outbox_status_next_attempt_idx" ON "outbox" USING btree ("status","next_attempt_at");--> statement-breakpoint
CREATE INDEX "paper_stocks_material_idx" ON "paper_stocks" USING btree ("material_id");--> statement-breakpoint
CREATE INDEX "payments_invoice_idx" ON "payments" USING btree ("invoice_id");--> statement-breakpoint
CREATE INDEX "payments_recorded_by_idx" ON "payments" USING btree ("recorded_by");--> statement-breakpoint
CREATE INDEX "press_runs_job_idx" ON "press_runs" USING btree ("job_id");--> statement-breakpoint
CREATE INDEX "press_runs_machine_idx" ON "press_runs" USING btree ("machine_id");--> statement-breakpoint
CREATE INDEX "press_runs_slot_idx" ON "press_runs" USING btree ("slot_id");--> statement-breakpoint
CREATE INDEX "press_runs_operator_idx" ON "press_runs" USING btree ("operator_id");--> statement-breakpoint
CREATE INDEX "price_book_versions_published_by_idx" ON "price_book_versions" USING btree ("published_by");--> statement-breakpoint
CREATE INDEX "product_rules_packaging_material_idx" ON "product_rules" USING btree ("packaging_material_id");--> statement-breakpoint
CREATE INDEX "proofs_job_idx" ON "proofs" USING btree ("job_id");--> statement-breakpoint
CREATE INDEX "proofs_artwork_file_idx" ON "proofs" USING btree ("artwork_file_id");--> statement-breakpoint
CREATE INDEX "proofs_asset_idx" ON "proofs" USING btree ("asset_id");--> statement-breakpoint
CREATE INDEX "proofs_decided_by_user_idx" ON "proofs" USING btree ("decided_by_user");--> statement-breakpoint
CREATE INDEX "proofs_evidence_asset_idx" ON "proofs" USING btree ("evidence_asset_id");--> statement-breakpoint
CREATE UNIQUE INDEX "proofs_token_hash_unique" ON "proofs" USING btree ("token_hash");--> statement-breakpoint
CREATE INDEX "quote_lines_quote_idx" ON "quote_lines" USING btree ("quote_id");--> statement-breakpoint
CREATE INDEX "quote_lines_design_idx" ON "quote_lines" USING btree ("design_id");--> statement-breakpoint
CREATE INDEX "quotes_customer_idx" ON "quotes" USING btree ("customer_id");--> statement-breakpoint
CREATE INDEX "quotes_status_idx" ON "quotes" USING btree ("status");--> statement-breakpoint
CREATE INDEX "quotes_created_by_idx" ON "quotes" USING btree ("created_by");--> statement-breakpoint
CREATE INDEX "quotes_decided_by_idx" ON "quotes" USING btree ("decided_by");--> statement-breakpoint
CREATE INDEX "quotes_decision_evidence_asset_idx" ON "quotes" USING btree ("decision_evidence_asset_id");--> statement-breakpoint
CREATE INDEX "quotes_price_book_version_idx" ON "quotes" USING btree ("price_book_version");--> statement-breakpoint
CREATE INDEX "schedule_slots_machine_idx" ON "schedule_slots" USING btree ("machine_id");--> statement-breakpoint
CREATE INDEX "schedule_slots_job_idx" ON "schedule_slots" USING btree ("job_id");--> statement-breakpoint
CREATE INDEX "settings_updated_by_idx" ON "settings" USING btree ("updated_by");--> statement-breakpoint
CREATE INDEX "shipments_job_idx" ON "shipments" USING btree ("job_id");--> statement-breakpoint
CREATE INDEX "shipments_pod_asset_idx" ON "shipments" USING btree ("pod_asset_id");--> statement-breakpoint
CREATE INDEX "stock_movements_material_idx" ON "stock_movements" USING btree ("material_id");--> statement-breakpoint
CREATE INDEX "stock_movements_job_idx" ON "stock_movements" USING btree ("job_id");--> statement-breakpoint
CREATE INDEX "stock_movements_actor_idx" ON "stock_movements" USING btree ("actor");--> statement-breakpoint
CREATE INDEX "account_user_id_idx" ON "account" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "session_user_id_idx" ON "session" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "verification_identifier_idx" ON "verification" USING btree ("identifier");
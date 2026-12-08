-- Integrity rules that the Drizzle schema DSL cannot express.

-- 1. No two live slots on the same machine may overlap (01-DOMAIN.md §7).
--    The service also locks the machine row; this constraint is the last line of defence.
CREATE EXTENSION IF NOT EXISTS btree_gist;
--> statement-breakpoint
ALTER TABLE "schedule_slots"
  ADD CONSTRAINT "schedule_slots_no_overlap"
  EXCLUDE USING gist ("machine_id" WITH =, tstzrange("starts_at", "ends_at") WITH &&)
  WHERE ("status" <> 'cancelled');
--> statement-breakpoint

-- 2. The audit log is append-only (SEC-LG-3). A trigger works on every database,
--    including PGlite in tests, unlike role grants.
CREATE OR REPLACE FUNCTION append_only_guard() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION '% is append-only (% blocked)', TG_TABLE_NAME, TG_OP USING ERRCODE = 'insufficient_privilege';
END;
$$ LANGUAGE plpgsql;
--> statement-breakpoint
CREATE TRIGGER "audit_log_no_update_delete"
  BEFORE UPDATE OR DELETE ON "audit_log"
  FOR EACH ROW EXECUTE FUNCTION append_only_guard();
--> statement-breakpoint
CREATE TRIGGER "audit_log_no_truncate"
  BEFORE TRUNCATE ON "audit_log"
  FOR EACH STATEMENT EXECUTE FUNCTION append_only_guard();
--> statement-breakpoint

-- 3. Same rule for the stock ledger: corrections are new `adjust` movements, never edits.
CREATE TRIGGER "stock_movements_no_update_delete"
  BEFORE UPDATE OR DELETE ON "stock_movements"
  FOR EACH ROW EXECUTE FUNCTION append_only_guard();

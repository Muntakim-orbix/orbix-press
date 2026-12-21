# 02 · Delivery phases

Work through the phases **in order**. Each phase ends with its **gate**: every command passes, then you update `PROGRESS.md` and make a commit. Never start a phase while the previous gate is red.

Standard gate (from Phase 0 on):
```
npm run lint && npm run typecheck && npm run test && npm run build
```
From Phase 2 on, also run `npm run test:e2e`.

Commit message format: imperative subject ≤ 72 chars, then a body explaining *why*. One phase may have several commits. The last commit of a phase starts with `Phase N:`.

---

## Phase 0 · Foundations

**Tasks**
1. `git switch -c feat/production-platform`. Commit the pending ORBIX rebrand (`public/logo.svg`, `public/orbix-logo.*`, `src/components/BrandLogo.tsx`, `layout.tsx`, `page.tsx`, `Navbar.tsx`) on its own first, titled `Rebrand to ORBIX Press`.
2. Tooling:
   - ESLint flat config: `eslint-config-next`, `typescript-eslint` strict-type-checked, `eslint-plugin-jsx-a11y`, and `no-restricted-imports` for the layering rules in `00-OVERVIEW.md` §4.
   - Prettier, and `tsconfig` `strict: true` + `noUncheckedIndexedAccess: true`. Fix or locally suppress existing errors with a `// TODO(phase-N)` note. Don't do a mass refactor.
3. Scripts in `package.json`: `typecheck` (`tsc --noEmit`), `test` (vitest run), `test:watch`, `test:coverage`, `test:e2e` (playwright), `db:generate`, `db:migrate`, `db:seed`, `db:studio`, `admin:create`, `format`, `format:check`.
4. Vitest config with two projects: `unit` (node + jsdom for components) and `integration` (node, PGlite). Add `@testing-library/react`, `@testing-library/user-event`, `fast-check`. Add Playwright with Chromium + mobile WebKit projects and `@axe-core/playwright`.
5. `src/env.ts`: validate `process.env` with Zod at startup (server-only). Variables are listed in `06-PRODUCTION-READINESS.md` §2. Add `.env.example` with no real values. **Never read or modify `.env.local`.**
6. `.github/workflows/ci.yml`: install with `npm ci`, then lint, typecheck, unit+integration (PGlite), integration on a Postgres 16 service container, build, Playwright e2e against `next start`, `npm audit --audit-level=high`. Cache npm and Playwright browsers. Upload Playwright traces on failure.
7. Security headers and CSP via `middleware.ts` (nonce-based script-src; see `05-SECURITY.md` SEC-HD).
8. Delete `tsconfig.tsbuildinfo` from git if tracked. Make sure `.gitignore` covers `playwright-report/`, `test-results/`, `coverage/`, `.env*` (keep `.env.example` with `!.env.example`).

**Acceptance:** the gate passes on a clean clone. One sample unit test, one sample e2e test (the landing page loads with zero serious axe violations) and the CI workflow file exist.

## Phase 1 · Database, auth and API skeleton

**Tasks**
1. Drizzle + `postgres`/Neon driver for runtime. Write the schema for **all** tables in `01-DOMAIN.md` (later phases only add services/UI, which means fewer migration churns). Run `npm run db:generate` to create the first migration. Check import paths against the **installed** drizzle-orm version (v1 RC changed some paths).
2. Test harness `tests/integration/setup.ts`: create a PGlite instance per test file, apply migrations with drizzle's `migrate()`, and provide factories (`makeUser({roles})`, `makeCustomer`, `makeMaterial`, `makeMachine`, …) plus `actorFor(user)`. If `TEST_DATABASE_URL` is set, use a node-postgres connection and a fresh schema per file instead (this is the CI Postgres job).
3. Better Auth: `src/server/auth/auth.ts` with the Drizzle adapter, `emailAndPassword` (min 10 chars, max 128, verification required **only** for ordering/approving, see Phase 2), password reset, the email adapter for sends, session expiry 7 days with a 1-day rolling update, cookies `httpOnly`, `secure` in production, `sameSite: 'lax'`, rate limiting on, and `trustedOrigins` from env. Mount it at `src/app/api/auth/[...all]/route.ts`. Generate the auth tables with the Better Auth CLI into the Drizzle schema.
4. A sign-up hook creates `user_roles(customer)` + `customers` + `customer_users` in one transaction.
5. `src/server/auth/session.ts`: `getActor()` returns `{ userId, roles, customerId, emailVerified } | null`. `requireActor()` throws `Unauthorized`.
6. `src/server/auth/permissions.ts`: the matrix from `01-DOMAIN.md` §1, `can`, `assertCan`.
7. `src/server/http/handler.ts`: `route({ auth: 'required'|'optional', input: zodSchema, handler })`. It enforces JSON content-type and the same-origin `Origin` check on non-GET requests, sets a request id, maps errors to the envelope `{ error: { code, message, details? } }` (codes: `UNAUTHORIZED` 401, `FORBIDDEN` 403, `NOT_FOUND` 404, `VALIDATION` 400, `CONFLICT` 409, `RATE_LIMITED` 429, `INTERNAL` 500, never leaking stack traces), and sets `Cache-Control: no-store`.
8. `audit(actor, action, entity, id, before, after)` helper, used inside service transactions.
9. `scripts/admin-create.ts` (CLI) and `scripts/seed-demo.ts`. The demo seed refuses to run when `NODE_ENV=production` unless `ALLOW_DEMO_SEED=true`. It seeds price book, materials, machines, demo staff for each role and demo customers, porting realistic values from `src/data/mockData.ts`.
10. `GET /api/health` → `{ status, db: 'ok'|'error', version }` (no secrets, no PII).
11. Replace `AuthModal.tsx` internals with real sign-in / sign-up using the Better Auth client. Add pages `/sign-in`, `/sign-up`, `/verify-email`, `/reset-password`. Keep the visual design. Remove the client-side role switcher; the role comes from the session.

**Acceptance:** sign-up → sign-in → sign-out works end to end. Wrong password → generic error. Rate limit triggers. Integration tests cover session resolution, sign-up side effects and `assertCan` against the matrix.

## Phase 2 · Guest studio, auth-gated Save / Export, My Designs  ← core user-facing requirement

**Tasks**
1. **Routing:** move the landing page to `/` and the studio to `/studio/[product]` and `/studio/d/[designId]`. `PressContext` keeps only language, theme and toasts. Studio state moves into a `useStudioDocument` hook (reducer + undo history already present in `DesignStudio`).
2. **Draft store** `src/client/drafts.ts` (IndexedDB via `idb-keyval` or `idb`): `saveDraft`, `loadDraft`, `listDrafts`, `deleteDraft`. Guests autosave on every change (debounced 800 ms). Guest uploads are stored as Blobs and referenced as `local:<id>` in the document. Show a subtle "Draft saved on this device" status. Cap drafts at 20 and 50 MB total, evicting the oldest.
3. **Auth gate** `src/client/auth-gate.tsx`: `requireAuth(intent)` where `intent = { kind: 'save'|'export'|'order'|'quote', draftId, options }`.
   - Signed in → run immediately.
   - Guest → persist the intent in `sessionStorage` and open the sign-in / create-account dialog (tabs, prefilled email remembered). After success: claim the draft, then resume the intent.
   - Closing the dialog keeps the draft and does nothing else.
   - The intent also survives full-page redirects (email verification, password reset) and is resumed on the next studio load if < 30 min old.
4. **Claim** (`POST /api/v1/designs/claim`): the client first uploads `local:` blobs via the upload flow (task 6), rewrites them to `asset:<id>`, then posts the document. The server validates the document schema, creates the design + version 1 and returns `{id, version}`. The client deletes the local draft and replaces the URL with `/studio/d/<id>`.
5. **Designs API** (`/api/v1/designs`): list (own, paginated, `?product=`), get, create, `PATCH` (autosave, with `version`, 409 on conflict, no new version), `POST /:id/versions` (explicit Save → new immutable version), duplicate, rename, soft delete. Signed-in autosave debounce 2 s. The conflict UI offers "reload theirs" or "overwrite with mine".
6. **Uploads:** `POST /api/v1/uploads` issues a client-upload token (Vercel Blob client upload; checks auth, content type and size). An upload-complete callback, or a `POST /api/v1/uploads/:id/complete` the client calls, verifies magic bytes and size server-side, computes sha256 and dimensions, and records the `assets` row. Local/test driver: filesystem under `.data/blobs` (gitignored). Allowed types: PNG, JPEG, WebP, PDF. **No SVG.**
7. **Export:** the Export button opens an options sheet (PDF print-ready / PNG per side, crop marks on/off) → `requireAuth({kind:'export'})` → save the current state as a new version → render each side with `html-to-image` (or equivalent) at product DPI (300; banners 100; cap 120 MP) → upload the bitmaps → `POST /api/v1/designs/:id/exports {version, format, cropMarks, sideAssetIds}` → the server checks ownership, image dimensions vs expected DPI ± 2 %, builds the PDF with pdf-lib (page = trim + bleed, TrimBox, BleedBox, crop marks in the slug if enabled) or a zip of PNGs → stores it as an asset → returns a signed download URL (5 min, `Content-Disposition: attachment`). Rate limit: 20 exports per user per hour.
8. **Save button:** guests go through `requireAuth({kind:'save'})` → claim. Signed-in users create an explicit version and see a toast.
9. **My Designs** `/account/designs`: grid with thumbnails (generated on explicit save: a 600 px PNG asset), open, duplicate, rename, delete (undo toast), export history per design.
10. **Order / Request quote** from the studio: `requireAuth({kind:'quote'})`. Wire it fully in Phase 3; until then it saves and routes to a placeholder.
11. Remove `localStorage` persistence of demo orders/designs in `PressContext`. On first load, clear the old key `cetakpro_my_state_v3`.

**Acceptance:** E2E-01…E2E-04 and E2E-11 in `03-TESTING.md` pass. A guest's work is never lost across the login/sign-up round trip (tested in both directions, and with a reload in between).

## Phase 3 · Estimate & quote, job creation, material check  (workflow area 1)

**Tasks**
1. `domain/money` (sen helpers, half-up rounding, MYR formatting via `Intl.NumberFormat('ms-MY', {currency:'MYR'})`).
2. `domain/imposition`, `domain/materials`, `domain/pricing` exactly per `01-DOMAIN.md` §4–6. Table-driven unit tests and property tests come first (TDD).
3. Price book admin (`/staff/settings/pricing`): edit stocks, finishing ops, product rules and machine rates as a **draft**. "Publish" creates a new `price_book_versions` row. Quotes reference the version.
4. Quotes API + UI:
   - Staff: create, edit lines (spec form with live engine breakdown visible to `money.read`), send (email with link), duplicate, discard. The list has filters (status, customer, date).
   - Customer: "Get instant quote" in the studio order panel. This replaces the client-side price calculation in `DesignStudio.tsx`: the server computes the price and the UI only displays it. The quote appears under `/account/quotes`, and the customer accepts it there (verified email required).
5. Accept → convert (one transaction): create the job (`intake`), copy the frozen spec into `jobs.ticket`, set dates (`start_date` = next working day, `due_date` = start + product lead time, editable by sales), run the **material check** (estimate → reserve → shortage flag), write the audit + timeline event, and enqueue the "order received" email.
6. Job intake screen (sales): PO number, dates, priority, assignments, production notes. Fields lock after `plate_ready` except notes.
7. Inventory UI: material list with on-hand / reserved / available / reorder level, low-stock badges, receive stock, adjust (reason required), ledger view per material.
8. Customer `/account/jobs` + `/account/jobs/[id]`: timeline built from `job_events` mapped to the existing 7-stage tracker design and i18n.

**Acceptance:** unit coverage ≥ 90 % on `domain/{money,pricing,imposition,materials}`. Integration tests cover the quote state machine, accept→job atomicity, reservation math, shortage flag and re-allocation on receive. E2E-04 and E2E-08 pass.

## Phase 4 · Prepress & file approval  (workflow area 2)

**Tasks**
1. Artwork: on job creation from a studio design, create artwork version 1 from the design version (source `studio`) and render a print PDF via the Phase 2 export pipeline (server-triggered: the job page has a "Generate print file" action for prepress that runs the same client renderer). Allow customer/prepress PDF/image uploads as new artwork versions.
2. `domain/preflight` checks per `01-DOMAIN.md` §8 for document, PDF and image inputs. Run on every new artwork version. Show the report UI with severities and fix hints. Override requires a reason and the `preflight.override` permission, and is audited.
3. Proofs: create (watermarked PDF), notify, the in-app and token pages, approve / request changes, supersede, hard proof with evidence. Approval locks the versions. The job advances `prepress → proofing → plate_ready` only via the guards.
4. Imposition: compute on proof approval. Prepress can adjust gutter/sheet/orientation (re-validated). Generate the imposition PDF and the RIP package zip. "Plates ready" checkbox for offset (consumes the plate material).
5. Prepress queue page `/staff/prepress`: columns for awaiting artwork, preflight issues, awaiting proof decision, ready for plates.

**Acceptance:** preflight fixtures cover pass/warn/fail for every check. Proof-token tests cover expiry, reuse, wrong token and timing-safe comparison. E2E-05 runs up to `plate_ready`. E2E-06 and E2E-10 pass.

## Phase 5 · Scheduling & production  (workflow area 3)

**Tasks**
1. Machines UI: register, capability fields, status, maintenance windows, impressions and service-due indicator.
2. `domain/scheduling.suggestSlot` + tests using a fixed clock and the holiday calendar.
3. Schedule board `/staff/schedule`: per-machine timeline (day/week), unscheduled-jobs tray, "Auto-schedule" (suggest → confirm), drag to move/resize with server validation and `version`, late-risk highlighting. Keyboard accessible: select a slot, arrow keys move it by 15 min, Enter confirms.
4. Press floor `/staff/floor` (tablet-first, large touch targets): "My machine" queue → Start run → log checks (colour/registration/density with OK/Not OK + value) → End run with good/spoiled/makeready counts → variance summary. Materials are consumed per `01-DOMAIN.md` §7.
5. Guards `plate_ready → scheduled → on_press → finishing` enforced and tested.

**Acceptance:** overlap prevention is tested in PGlite (lock path) **and** in the CI Postgres job (two concurrent transactions → exactly one succeeds). E2E-05 runs up to `finishing`.

## Phase 6 · Finishing, dispatch & billing  (workflow area 4)

**Tasks**
1. Finishing steps generated from the ticket. `/staff/finishing` queue per operation; start/complete with qty in/out. Optional schedule slots for finishing machines (cutter, folder, laminator, foil).
2. Packing: carton count from the BOM (consumes packaging material). Dispatch: create a shipment (pickup / own delivery / courier + tracking), delivery note PDF, mark delivered with receiver name and optional proof-of-delivery photo.
3. Invoices: auto-draft on `packing`, accounts edit extras, issue (gapless number, PDF), record payments (idempotency key), partial payments, void with reason, overdue derivation, `/account/invoices` for customers. Completing a job requires an issued/paid invoice.
4. Accounts dashboard: current-month sales, receivables ageing (0–30/31–60/61–90/90+), tax collected (from invoices only), overdue list. Port the visual style of the existing `StaffPortal` accounts view.
5. Cron endpoints from `01-DOMAIN.md` §10 + `vercel.json` cron config.

**Acceptance:** E2E-05 golden path passes from quote to completed + paid. Integration tests cover the invoice numbering under concurrency (CI Postgres), payment over-pay rejection, idempotency, void rules and cron auth.

## Phase 7 · Hardening & release candidate

**Tasks**
1. Run the full security checklist in `05-SECURITY.md` §5. Fix the findings and write `docs/production/SECURITY-REPORT.md`.
2. Performance: bundle analysis, lazy-load `three` and the studio panels, image optimisation, DB indexes for every list filter (check with `EXPLAIN` on seeded data: 10k jobs, 100k movements), N+1 review.
3. Accessibility pass (axe on all key pages + manual keyboard walkthrough of the studio, auth gate, schedule board and press floor).
4. Observability: structured logger (pino) with request ids, Sentry wired by env, audit log viewer for admin with filters.
5. Docs: update `README.md` (setup, scripts, architecture), `docs/production/RUNBOOK.md` (deploy, rollback, migrations, restore, secret rotation, incidents) and `docs/production/USER-GUIDE.md` (one page per role).
6. Fill in the traceability matrix in `04-QUALITY.md` with real test file names. Write `docs/production/QA-REPORT.md`: test counts, coverage, e2e results, known issues with severity.

**Acceptance:** every release criterion in `04-QUALITY.md` §7 is met, or listed as a known issue with owner and severity.

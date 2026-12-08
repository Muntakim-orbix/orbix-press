# 03 · Test strategy and test cases

## 1. Pyramid and tools

| Level | Tool | Runs on | What it proves | Target |
|---|---|---|---|---|
| Unit | Vitest (+ fast-check) | node | Pure domain logic: money, pricing, imposition, BOM, scheduling, preflight rules, state machines, design-document schema, permission matrix | `src/server/domain/**` ≥ 90 % lines, ≥ 85 % branches |
| Component | Vitest + Testing Library (jsdom) | node | Auth gate, studio save/export buttons, forms, conflict dialog, timeline | Key components covered; behaviour, not snapshots |
| Integration | Vitest + PGlite (local/CI) and Postgres 16 (CI job) | node | Services + SQL + transactions + authorization + route handlers (call `GET`/`POST` exports directly with `Request` objects) | Every API route has success, validation, auth and permission tests |
| E2E | Playwright (Chromium desktop, WebKit iPhone 14) | `next build && next start` against a seeded PGlite/Postgres | Real user journeys across the UI | E2E-01 … E2E-14 green |
| Accessibility | `@axe-core/playwright` | inside E2E | No serious/critical violations | Landing, studio, auth dialog, account pages, each staff page |
| Performance | Lighthouse CI (landing, studio), `next build` size output | CI | Budgets in `00-OVERVIEW.md` §6 | Fails CI if over budget |
| Security | Integration suite + `npm audit` + secret scan (gitleaks action) + the manual checklist | CI + Phase 7 | `05-SECURITY.md` requirements | All SEC-* tests green |

Overall line coverage gate: **≥ 75 %** (`vitest --coverage`, v8 provider). Coverage gates must not be lowered to pass. Write tests instead.

**Rules**
- Tests are deterministic: inject `now` (domain) or use `vi.useFakeTimers` / a `clock` adapter (services). There is no real network: the email and blob adapters have in-memory drivers in tests.
- Each integration test file gets a fresh database. Use factories; don't share a mutable seed between tests.
- E2E uses its own seed (`scripts/seed-e2e.ts`) with fixed users per role and known passwords from env (`E2E_PASSWORD`). Tests create their own customers with unique emails.
- Never use `test.skip`/`it.only` in committed code. Flaky tests are fixed or quarantined with an issue reference in `PROGRESS.md`.
- Name tests by behaviour: `it('rejects accepting an expired quote with 409')`.

## 2. Unit test cases (minimum set)

**Money:** half-up rounding at .5 sen boundaries; summing lines then taxing equals the expected value for 0, 1 and many lines; tax 0 when `tax.enabled=false`; MYR formatting; rejects non-integers.

**Imposition:** fixture 90×54 / SRA3 → 21-up not rotated (`01-DOMAIN.md` §6); A4 tri-fold 297×210 on SRA3 → 2-up; oversize item → 0 + error; tie prefers upright; gutter 0; property: `ups × itemArea ≤ usableArea`, every layout cell is inside the sheet and cells don't overlap.

**Materials/BOM:** the worked example → 56 sheets; duplex vs non-duplex makeready; finishing waste accumulates per op; offset plates = colours front + back; large-format m² with waste; cartons ceil; zero quantity rejected.

**Pricing:** table of ≥ 12 specs across 4 products × processes with hand-checked breakdowns (write the arithmetic in a comment next to each expected value); min charge applies; express multiplier; process switches digital → offset at the threshold; forced process warning; property tests from `01-DOMAIN.md` §5; determinism (same input → identical output, deep equal).

**State machines:** for quote, job, proof and invoice, every (state, event) pair is either allowed with the documented guard or rejected. Generate the pairs from the transition table and assert the full matrix. Also on_hold returns to the previous state, and cancel after on_press needs admin.

**Scheduling:** empty machine → starts at the next working minute; skips Sunday and a public holiday from `holidays.ts`; skips a maintenance window; never overlaps existing slots; picks the earliest end across machines; tie → cheaper rate; capability filter excludes a 2-colour press for a 4-colour job; late-risk flag when finishing buffer is exceeded; spans to the next day only within working hours.

**Preflight:** for each check × input type: pass, warn, fail fixtures (generated with pdf-lib/sharp in `tests/fixtures/build.ts`): correct size with bleed; no bleed box; wrong page count; 72-PPI image; non-embedded StandardFont; RGB image; Separation spot colour detected; missing OutputIntents → warn; encrypted PDF → fail; random bytes named `.pdf` → fail; oversized page count → fail.

**Design document schema:** a valid template from `src/data/templates.ts` passes (**every** shipped template must pass, iterated in a loop); rejects unknown keys, `javascript:` / `data:` / `http:` imageSrc, `url(` / `expression(` / `;` / `}` in backgroundColor, 401 elements, an unknown sideId, `__proto__` keys, non-finite numbers, and strings over their limits.

**Permissions:** the matrix is total (every permission × role defined). `can()` for a multi-role user is the union of its roles.

## 3. Component tests

- `AuthGate`: as a guest, triggering `export` opens the dialog and stores the intent. A simulated sign-in success calls claim and then export exactly once. Cancel keeps the draft and runs no action. When already signed in, the action runs without the dialog.
- Studio Save button: guest → gate. Signed in → calls create-version and shows a toast. Disabled while saving.
- Conflict dialog on 409: both choices call the right API.
- Quote breakdown hides costs when the user lacks `money.read`.
- Job timeline renders the stages in EN/MS/ZH.

## 4. Integration test cases

**Authorization matrix (generated):** `tests/integration/authz.matrix.test.ts` iterates a route table `{method, path, permission, ownership?}` × all roles + anonymous. Expected: anonymous → 401; role without permission → 403; a customer touching another customer's resource → **404** (no existence leak). Adding a route without adding it to the table fails a "route table is complete" test that scans `src/app/api/v1/**/route.ts`.

**Per area (in addition to happy paths):**
- Auth: sign-up creates customer + role + link atomically; duplicate email → generic response (no enumeration); sign-in rate limit → 429; a revoked session (sign-out elsewhere) → 401; an unverified email can save/export but not accept a quote or approve a proof (403 `EMAIL_NOT_VERIFIED`).
- Designs: claim validates the document; autosave with a stale version → 409; another user's design → 404; soft delete hides it from the list; an `asset:` ref owned by another user → 400; read returns signed URLs, never raw blob keys.
- Exports: unauthenticated → 401; bitmap DPI mismatch → 400; PDF has the correct MediaBox/TrimBox/BleedBox (parse the output with pdf-lib in the test); the export rate limit triggers; an audit row is written.
- Uploads: wrong magic bytes → 400 and the blob is deleted; SVG → 400; over-size → 400.
- Quotes: the totals the server computes ignore any client-sent price; accepting an expired one → 409; a customer can't accept another's; accept→job is atomic (inject a failure in the job insert → no partial state); the price book changes after send → the quote is unchanged.
- Materials: reservation within stock; shortage sets the flag and reserves only what's available; receiving stock re-allocates oldest-due first; cancel releases; consumption at run end moves reserved → consumed, waste recorded; the invariant `on_hand ≥ 0` holds under concurrent reservations (CI Postgres: 10 parallel reservations against stock for 3 → exactly 3 succeed fully).
- Prepress/proofs: preflight fail blocks `prepress → proofing` (409); override without reason → 400; override by sales → 403; the proof token is hashed in the DB; expired → 410; second decision → 409; approval locks the design version (a later design PATCH → 409 `DESIGN_LOCKED`).
- Schedule: overlapping slot → 409; a slot in a maintenance window → 409; the version conflict on drag → 409; concurrency (CI Postgres): two parallel inserts on the same window → one succeeds.
- Production: end run without counts → 400; the `on_press → finishing` guard; impressions incremented.
- Billing: invoice auto-drafted on `packing`; issue assigns sequential numbers (CI Postgres: 20 parallel issues → 20 distinct, gapless numbers); overpayment → 400; a repeated idempotency key returns the same payment; void keeps the number; completing a job without an issued invoice → 409.
- Cron: missing/wrong bearer → 401; quotes-expire is idempotent.
- Audit: every mutating service in the route table writes exactly one audit row per call (assert in a shared helper).

## 5. E2E scenarios (Playwright)

| ID | Journey |
|---|---|
| E2E-01 | Guest opens `/studio/visiting-card`, picks a template, edits the name, clicks **Export → PDF** → auth dialog → **Create account** → export downloads (assert a non-empty `%PDF` download) → the design is listed in My Designs. |
| E2E-02 | Guest edits, reloads the page → the edit is still there (IndexedDB draft); "Draft saved on this device" is shown. |
| E2E-03 | Guest edits, clicks **Save** → signs in with an existing account → back in the studio at `/studio/d/<id>` with the same content; toast "Saved". |
| E2E-04 | Customer (verified) requests an instant quote from a design, accepts it → the job appears in `/account/jobs` with status Intake and the server-computed price. |
| E2E-05 | **Golden path:** sales creates a quote for a customer → the customer accepts → prepress: preflight pass → proof → the customer approves via the token link → imposition + RIP package → production auto-schedules → operator starts/ends the run → finishing steps done → dispatch with courier tracking → accounts issue the invoice → payment recorded → job completed; the customer sees every stage in the timeline. |
| E2E-06 | An upload with a 72-PPI image → preflight fail shown → the "Send proof" control is disabled → prepress overrides with a reason → proceeds; the audit entry is visible to admin. |
| E2E-07 | Customer A opens customer B's job URL → 404 page; staff without `money.read` see no prices on the job page. |
| E2E-08 | A job needing more paper than is in stock shows the "Material shortage" flag; the Start-run button is disabled; production receives stock → the flag clears. |
| E2E-09 | Language switch EN → BM → 中文 on the landing page and studio persists across navigation; axe scans of the key pages. |
| E2E-10 | An expired proof link shows an expiry message with a "request a new link" action; no decision is possible. |
| E2E-11 | A guest closes the auth dialog → stays in the studio with the draft intact; later signs up from the navbar → the pending intent is **not** auto-run (> 30 min or cancelled) but the draft is offered for claiming. |
| E2E-12 | Two browser contexts edit the same design → the second save gets the conflict dialog → "reload theirs" shows the first user's change. |
| E2E-13 | Mobile WebKit: landing → studio → edit text → export gate → sign up works on a narrow viewport. |
| E2E-14 | Staff role navigation: each role sees only its menu items; direct URL access to another area → 403 page. |

## 6. Manual / exploratory charters (Phase 7)

1. Explore the studio for 30 min, trying to lose work (refresh mid-drag, close the tab during the auth dialog, sign up with an unverified email, network offline during save).
2. Act as a press-floor operator on a tablet: can you log a run with gloves-sized tap targets and poor lighting (dark mode)?
3. Try to get a price without the server (DevTools: edit request bodies, replay old quote ids, change quantities after acceptance).
4. Upload hostile files: polyglot PDF/HTML, zip bomb-like PDFs (huge object streams), 30 000 × 30 000 PNG, EXIF-rotated JPEG, a file named `../../x.pdf`.
5. Time-zone edge cases: a job due at 23:30 MYT, cron around midnight, the server running in UTC.

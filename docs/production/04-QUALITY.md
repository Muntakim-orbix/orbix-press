# 04 · Software quality assurance

## 1. Quality goals (ISO/IEC 25010 mapping)

| Characteristic | What it means here | How we assure it |
|---|---|---|
| Functional suitability | The four workflow areas behave as specified, with correct money and stock maths | Domain unit tests, state-machine matrix, golden-path E2E, UAT with press staff |
| Reliability | No lost designs, orders or payments; recoverable from failures | Transactions, outbox retries, idempotency keys, optimistic concurrency, PITR + restore drill |
| Security | Only the right people see and change data | `05-SECURITY.md`, authz matrix tests, external review before launch |
| Performance efficiency | Fast studio and staff screens on ordinary hardware | Budgets in `00-OVERVIEW.md` §6, Lighthouse CI, indexes checked with `EXPLAIN` |
| Usability / accessibility | Customers finish a design and order without help; operators log runs quickly | WCAG 2.2 AA, axe, keyboard walkthroughs, UAT task success ≥ 90 % |
| Maintainability | Small modules, clear layers, tests document behaviour | Layering lint rules, file size limit, review checklist, ADRs |
| Compatibility | Latest 2 versions of Chrome, Edge, Safari, Firefox; iOS Safari 17+; Android Chrome | Playwright Chromium + WebKit, manual smoke on Firefox |

## 2. Coding standards

- TypeScript `strict`, `noUncheckedIndexedAccess`. No `any` (lint error); `unknown` + narrowing instead. No non-null assertions in server code.
- Domain functions are pure and documented with a one-line summary plus units (`mm`, `sen`, `bp`).
- New files ≤ 400 lines. The existing large components (`StaffPortal.tsx` 1 800 lines, `DesignStudio.tsx` 1 100 lines) are split **when touched**, by feature folder. Don't do big-bang rewrites.
- UI text goes through `translations.ts` for customer-facing screens. No hard-coded currency formatting: use `domain/money`.
- Errors: services throw typed `AppError(code, message, details)`. No silent `catch {}`. Log once at the boundary.
- Database: every query lives in a service. Lists are paginated (default 25, max 100) and sorted deterministically. Every foreign key has an index. No `SELECT *` into API responses: map to DTOs, so internal columns (token hashes, blob keys, costs for unauthorised roles) never leak.
- Comments explain *why*, not what.

## 3. Definition of Done (per task)

- [ ] Behaviour matches `01-DOMAIN.md` / `02-PHASES.md`. Any deviation is written down in `PROGRESS.md` → "Decisions & deviations".
- [ ] Tests at the right level were written **first or with** the code, and they fail without the change.
- [ ] `npm run lint && npm run typecheck && npm run test && npm run build` pass. E2E passes for user-facing changes.
- [ ] Authorization is enforced in the service and covered by the authz matrix.
- [ ] Inputs are validated with Zod. Outputs are mapped to DTOs.
- [ ] Mutations are audited, and the ones that need it are idempotent/versioned.
- [ ] Loading, empty, error and permission-denied states exist in the UI. The keyboard works. No new axe violations.
- [ ] No secrets, PII or tokens in logs, errors, URLs or the client bundle.
- [ ] Migrations are forward-only and backward-compatible with the previous release (expand → migrate → contract).
- [ ] Docs updated when behaviour, config or operations change.

## 4. Code review checklist

Correctness (state guards, rounding, time zones) · authorization and ownership in the query · input validation · transaction boundaries · race conditions (locks/versions) · error handling and user-facing messages · N+1 queries and missing indexes · test quality (asserts behaviour, deterministic) · accessibility · i18n · bundle impact · logging hygiene · migration safety.

## 5. Defect management

| Severity | Definition | Release rule |
|---|---|---|
| S1 Critical | Data loss, security breach, wrong money/stock, workflow blocked with no workaround | Blocks release; fix immediately |
| S2 Major | Feature broken with a painful workaround; wrong status/notification | Blocks release |
| S3 Minor | Cosmetic or rare edge case with an easy workaround | Allowed if logged with an owner |
| S4 Trivial | Typos, polish | Allowed |

Every bug fix includes a regression test that reproduces it first.

## 6. Traceability matrix (fill in test file names during implementation)

| Req | Requirement (from the business brief) | Implementation | Tests |
|---|---|---|---|
| R-0.1 | Guests can create and edit designs | Phase 2 drafts | E2E-02, drafts unit |
| R-0.2 | Save requires sign-in / create account, without losing work | auth gate + claim | E2E-03, E2E-11, AuthGate component |
| R-0.3 | Export requires sign-in / create account; produces print-ready PDF/PNG | export pipeline | E2E-01, exports integration |
| R-1.1 | Estimate & quote from stock, ink/colours, run length and finishing | `domain/pricing`, quotes | pricing unit + properties, quotes integration, E2E-04/05 |
| R-1.2 | Job creation with PO, start/due dates, assigned staff, production notes | jobs service, intake UI | jobs integration, E2E-05 |
| R-1.3 | Material check: paper, ink, plates, packaging; low-stock and waste allowances flagged | `domain/materials`, inventory | BOM unit, materials integration, E2E-08 |
| R-2.1 | Preflight: resolution, bleed, fonts, CMYK/spot colours | `domain/preflight` | preflight unit fixtures, E2E-06 |
| R-2.2 | Proofs to the client for sign-off before press | proofs | proofs integration, E2E-05, E2E-10 |
| R-2.3 | Imposition and plate/RIP prep | `domain/imposition`, PDF adapter | imposition unit, E2E-05 |
| R-3.1 | Machine assignment by capacity, maintenance status and turnaround | `domain/scheduling`, schedule board | scheduling unit, schedule integration |
| R-3.2 | Press run: colour/registration checks, actual counts and waste logged | press runs | production integration, E2E-05 |
| R-4.1 | Finishing: cutting, folding, binding, lamination, foil per job ticket | finishing steps | finishing integration, E2E-05 |
| R-4.2 | Dispatch: packing, pickup/delivery, status → complete | shipments | dispatch integration, E2E-05 |
| R-4.3 | Invoices generated; payments recorded | invoices | billing integration, E2E-05 |

## 7. Release criteria (go-live gate)

1. Every phase gate is green on `main`, in CI, on a clean clone.
2. Coverage thresholds met (`03-TESTING.md` §1). E2E-01…14 green on two consecutive runs (no flakes).
3. Zero open S1/S2 defects. All S3s logged with an owner.
4. `05-SECURITY.md` §5 checklist complete. No high/critical `npm audit` findings, or each one documented as not exploitable. An external penetration test is booked or done (recommended before handling real customer data).
5. Lighthouse budgets met. Zero serious/critical axe violations.
6. Staging restore drill done and timed (≤ RTO). Runbook reviewed.
7. UAT signed off by one person from each role (sales, prepress, production, finishing, dispatch, accounts) using the scripts in `USER-GUIDE.md`, with task success ≥ 90 %.
8. Legal/business confirmations: tax rate and invoice format confirmed by accounts; privacy notice (PDPA) and terms published.

## 8. UAT scripts (outline; write them in full in Phase 7)

- **Sales:** create a quote for a walk-in customer (A5 flyers, 4/4, 150 gsm, 5 000, matt lamination), send it, record acceptance with a PO, create the job with the due date and notes.
- **Prepress:** take the job, upload a supplied PDF, read the preflight report, send the proof, handle a change request, approve the second proof, produce the imposition and RIP package.
- **Production:** auto-schedule this week's jobs, move one around a maintenance window, run a job on the floor tablet, log checks and counts.
- **Finishing / Dispatch:** complete cut + laminate, pack, dispatch by courier with tracking, mark delivered.
- **Accounts:** review the auto-drafted invoice, add a rush charge, issue it, record a partial then a full payment, check the receivables ageing.
- **Customer:** design a card as a guest, sign up at export, order it, approve the proof by email link, track delivery, download the invoice.

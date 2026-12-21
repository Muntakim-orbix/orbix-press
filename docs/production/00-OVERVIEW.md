# ORBIX Press — Production Plan · Overview

Written 8 December 2026. Base: branch `vercel-cetakpro` (customer design studio, rebranded to ORBIX Press).
Audience: the engineer or coding agent who will implement it. Read every file in `docs/production/` before writing code.

| File | Contents |
|---|---|
| `00-OVERVIEW.md` | Goals, scope, architecture, key decisions (this file) |
| `01-DOMAIN.md` | Data model, state machines, pricing / imposition / material / scheduling algorithms, permission matrix |
| `02-PHASES.md` | Ordered delivery phases, tasks, acceptance criteria, gates |
| `03-TESTING.md` | Test strategy, concrete test cases, coverage targets |
| `04-QUALITY.md` | Software quality assurance: standards, Definition of Done, traceability, release criteria |
| `05-SECURITY.md` | Threat model, security requirements, verification |
| `06-PRODUCTION-READINESS.md` | Infrastructure, configuration, observability, operations, launch checklist |
| `PROGRESS.md` | Living checklist, updated at the end of every phase |

---

## 1. Where we are

The app is a polished **frontend-only demo**. One page (`src/app/page.tsx`) switches views with React state. All data lives in `src/context/PressContext.tsx`, seeded from `src/data/mockData.ts` and saved to `localStorage`. The "login" (`AuthModal.tsx`) is a mock and the role is a client-side switch. Prices are computed in the browser (`DesignStudio.tsx` ~line 381). There are no tests, no database, no API and no access control.

The design studio itself (`DesignStudio.tsx`, `src/components/studio/*`, `CanvasElementView.tsx`, `ArtworkThumbnail.tsx`, `Design3DPreview.tsx`) is the product's strongest asset. **Keep its look and behaviour.** The `DesignTemplate` / `CanvasElement` types in `src/types/press.ts` remain the design document format.

Other branches hold useful reference code. They are **not** to be merged:
- `main`: server-side sessions, scrypt passwords, authorization, BOM-based stock draw and `scripts/security-check.mjs` (a good model for API security tests).
- `production-app`: signed session cookies on Vercel, machines, inventory ledger.

Read them with `git show <branch>:<path>`.

## 2. Goals

1. **Open studio, gated persistence.** Anyone can create and edit designs without an account. Drafts survive reloads on that device. **Save to account**, **Export** (PDF/PNG) and **Order / Request quote** ask the user to sign in or create an account, then finish the action they started without losing work.
2. **Real press workflow.** Implement the four areas the business specified:
   1. Inquiry, quoting and order intake (estimate & quote, job creation, material check)
   2. Prepress and file approval (preflight, proofing, imposition and plate/RIP prep)
   3. Press scheduling and production (machine assignment, press run logging)
   4. Finishing, delivery and billing (post-press steps, dispatch, invoicing)
3. **Production grade.** Persistent database, real authentication, server-side authorization and pricing, audit trail, automated tests, CI, observability, documented operations and a security review.

## 3. Scope

**In scope (v1)**
- Customer: studio (guest + signed in), My Designs, exports, instant quotes for standard products, quote acceptance, job tracking, proof approval, invoices.
- Staff: quotes, jobs, prepress (artwork, preflight, proofs, imposition, plate/RIP package), scheduling board, press-floor run logging, finishing queue, dispatch, invoices and payments, inventory, machines and maintenance windows, customers, users, settings (price book, tax), audit log.
- EN / BM / 中文 for customer-facing screens (keep `src/data/translations.ts`). Staff screens may launch in English with i18n keys in place.

**Out of scope (v1). Record them as follow-ups, do not build them:**
- Online card/FPX payment gateway (invoices are paid offline; staff record payments).
- Multi-tenancy / SaaS (single press company).
- Direct RIP/CTP device integration (v1 produces a downloadable hand-off package).
- Vector (text-preserving) PDF export from the studio (v1 is high-resolution raster in a correctly boxed PDF; see ADR-6).
- HR, payroll, purchasing POs (exist on other branches; not part of this brief).
- Native mobile apps.

## 4. Architecture

```
Browser ── Next.js 15 App Router (Vercel)
            ├─ Server Components / Route Handlers  /api/v1/*   ← Zod-validated JSON API
            ├─ Better Auth                          /api/auth/* ← sessions in Postgres
            ├─ src/server/services/*   (authorization + transactions + audit)
            ├─ src/server/domain/*     (PURE functions: pricing, imposition, BOM, scheduling, preflight rules, state machines)
            └─ adapters: db (Drizzle), blob storage, email, PDF (pdf-lib), clock, id
Postgres (Neon)    Vercel Blob (private)    Resend (email)    Sentry (errors)    Vercel Cron
```

**Layering rules (enforced in review and by ESLint `no-restricted-imports`):**
- `src/server/domain/**` imports nothing from db, Next.js, React or adapters. It is pure, deterministic and takes a `now` parameter instead of reading the clock.
- `src/server/services/**` is the **only** place that touches the database. Every service function takes an `actor` (the session user) as its first argument and checks permissions itself. Route handlers never query the db directly.
- `src/app/api/v1/**` route handlers do four things: parse input with Zod, resolve the session, call one service, map the result or error to HTTP.
- Client components never import from `src/server/**` (`import "server-only"` at the top of every server module).

**Target directory layout**
```
src/
  app/
    (public)/page.tsx                    landing
    (public)/studio/[product]/page.tsx   studio (guest OK)
    (public)/studio/d/[designId]/page.tsx
    (auth)/sign-in, sign-up, verify-email, reset-password
    (customer)/account/{designs,quotes,jobs,jobs/[id],proofs/[id],invoices}
    proof/[token]/page.tsx               token link for proof sign-off
    (staff)/staff/{dashboard,quotes,jobs,jobs/[id],prepress,schedule,floor,finishing,dispatch,invoices,inventory,machines,customers,users,settings,audit}
    api/auth/[...all]/route.ts           Better Auth
    api/v1/...                           application API
    api/health/route.ts
    api/cron/[job]/route.ts
  server/
    db/{index.ts,schema/*.ts,migrations/}
    auth/{auth.ts,session.ts,permissions.ts}
    domain/{money,pricing,imposition,materials,scheduling,preflight,design-document,state-machines}/
    services/{designs,exports,uploads,quotes,jobs,inventory,prepress,proofs,schedule,production,finishing,dispatch,invoices,customers,users,settings,audit}.ts
    adapters/{blob,email,pdf,clock,ids,ratelimit}.ts
    http/{handler.ts,errors.ts,origin.ts}
  client/            api client, hooks, draft store (IndexedDB), auth-gate
  components/        existing UI, split as touched
  types/press.ts     shared client-safe types (keep)
tests/{unit,integration,fixtures}   e2e/
```

## 5. Key decisions (ADR summaries)

| # | Decision | Why | Rejected |
|---|---|---|---|
| ADR-1 | **Postgres (Neon) + Drizzle ORM + drizzle-kit migrations** | Relational workflow data, transactions and row locks for stock and scheduling, typed SQL. Neon fits Vercel. | localStorage / in-memory (the `main` branch approach; loses data on deploy). Prisma (heavier serverless cold start; either would work). |
| ADR-2 | **Tests run on PGlite** (in-process Postgres) locally and in CI. A second CI job runs the same suite against a Postgres 16 service container. | Agents and new developers can run integration tests with no Docker. The real-Postgres job catches PGlite gaps and real concurrency. | SQLite (different SQL dialect). Mocks (do not test SQL). |
| ADR-3 | **Better Auth** (email + password, email verification, password reset, DB sessions, built-in rate limiting) with the Drizzle adapter. Roles live in our own `user_roles` table. | Proven library, session revocation, no hand-rolled crypto. | Hand-rolled scrypt + signed cookies (the `production-app` approach; more for us to own). Clerk/Auth0 (external dependency, cost, data residency). |
| ADR-4 | **Money = integer sen (`bigint`/`integer`), never floats.** One `Money` helper module. Tax rate is a setting, not a constant. | Rounding correctness for invoices. | Floats (the current code: `toFixed(2)`). |
| ADR-5 | **Guest drafts in IndexedDB, claimed on login.** Guest uploads stay as Blobs in IndexedDB until sign-in. | No anonymous writes to our storage (abuse/cost), and work survives reloads. | Anonymous server sessions (spam storage, GDPR/PDPA surface). localStorage (5 MB cap; images break it). |
| ADR-6 | **Export: the client renders each side to a bitmap at product DPI. The server validates it and assembles a PDF with pdf-lib (MediaBox = trim + bleed, TrimBox, BleedBox, optional crop marks), stores it in private Blob and returns a short-lived download URL.** | Works with the existing DOM-based renderer and fits Vercel function limits. The server records each export (it is account-gated and audited). | Server-side headless Chromium for vector PDF: better output but heavy on serverless. Planned as a follow-up worker. |
| ADR-7 | **Pricing, BOM, imposition and scheduling are pure domain functions with versioned price books.** Quotes store a full pricing snapshot. | Testable; old quotes don't drift when prices change. | Price in UI (current). |
| ADR-8 | **Explicit state machines** for quotes, jobs, proofs and invoices (transition table + guard functions in `domain/state-machines`). Services reject illegal transitions with `409`. | Workflow integrity; one tested source of truth. | Ad-hoc status updates. |
| ADR-9 | **Optimistic concurrency:** mutable aggregates (designs, jobs, quotes, schedule slots) have `version int`. Writes send the version and a mismatch returns `409 CONFLICT`. | Autosave plus several staff editing the same job. | Last-write-wins. |
| ADR-10 | **Real URLs instead of one-page view switching.** `PressContext` shrinks to UI preferences (language, theme). Server data comes from the API. | Deep links (proof emails, job links), auth boundaries per route group, code splitting. | Keeping `activeView` state. |

## 6. Non-functional targets

| Area | Target |
|---|---|
| Availability | 99.5 % monthly (Vercel + Neon) |
| API latency | p95 < 400 ms for reads, < 800 ms for writes (excluding export/PDF) |
| Export | ≤ 15 s for a 2-sided card / A4 tri-fold; banners capped at 100 DPI and 120 MP per side |
| Web vitals | Landing LCP < 2.5 s, INP < 200 ms, CLS < 0.1 on mid-range mobile (4G) |
| Bundle | Studio route first-load JS ≤ 350 KB gzip; `three` loaded only when the 3D preview opens |
| Accessibility | WCAG 2.2 AA; zero serious/critical axe violations on key pages |
| Data | RPO ≤ 15 min (Neon PITR), RTO ≤ 2 h; restore drill before launch |
| Security | OWASP ASVS 4.0 Level 2 for the areas listed in `05-SECURITY.md` |

## 7. Glossary

- **Trim**: final cut size. **Bleed**: artwork past the trim (3 mm default) that gets cut off. **Safe zone**: inner margin for text.
- **Preflight**: automatic file checks before print. **Proof**: copy the client approves. **Imposition**: arranging pages/items on a press sheet. **Up**: number of items per sheet.
- **Plate**: offset printing plate, one per colour per side. **RIP**: Raster Image Processor; converts files for the press/platesetter.
- **Makeready**: setup sheets/time before a press run. **Spoilage**: wasted sheets.
- **SST**: Malaysian Sales & Services Tax. **sen**: 1/100 MYR.

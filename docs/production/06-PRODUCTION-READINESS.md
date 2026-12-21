# 06 · Production readiness

## 1. Environments

| Env | Hosting | Database | Blob | Email | Purpose |
|---|---|---|---|---|---|
| local | `next dev` | PGlite file (`.data/pglite`) or local Postgres via `DATABASE_URL` | filesystem driver `.data/blobs` | console driver (logs links) | Development |
| test | Vitest/Playwright | PGlite in-memory / CI Postgres service | memory driver | memory driver (tests read sent mails) | Automated tests |
| preview | Vercel Preview (per PR) | Neon branch per preview | Vercel Blob (preview store) | Resend test mode | Review; may run the demo seed (`ALLOW_DEMO_SEED=true`) |
| production | Vercel Production, region `sin1` | Neon main branch (Singapore), PITR enabled | Vercel Blob (private) | Resend with a verified domain (SPF, DKIM, DMARC) | Live |

Driver selection is by env (`BLOB_DRIVER=fs|vercel|memory`, `EMAIL_DRIVER=console|resend|memory`, `DB_DRIVER=pglite|postgres|neon`). Adapters share one interface, and tests cover each interface with the memory driver.

## 2. Configuration (validated in `src/env.ts`)

| Variable | Required in prod | Notes |
|---|---|---|
| `APP_URL` | ✔ | Canonical origin; used for Origin checks, email links, Better Auth `baseURL` |
| `DATABASE_URL` | ✔ | Pooled Neon URL for runtime |
| `DATABASE_URL_UNPOOLED` | ✔ | Direct URL for migrations |
| `BETTER_AUTH_SECRET` | ✔ | ≥ 32 random bytes |
| `BLOB_READ_WRITE_TOKEN` | ✔ | Vercel Blob |
| `RESEND_API_KEY`, `EMAIL_FROM` | ✔ | |
| `CRON_SECRET` | ✔ | Bearer token for `/api/cron/*` |
| `SENTRY_DSN`, `NEXT_PUBLIC_SENTRY_DSN` | recommended | Errors only; no PII |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | recommended | App-level rate limits across instances (fallback: Postgres-backed limiter table) |
| `HIBP_ENABLED` | optional | Breached-password check |
| `LOG_LEVEL` | optional | default `info` |
| `ALLOW_DEMO_SEED` | never in prod | |

The app refuses to boot in production if a required variable is missing or weak (e.g. a short secret).

## 3. Database operations

- Migrations are generated with drizzle-kit and committed. They are applied in a **release step** (`npm run db:migrate` in the Vercel build for production using `DATABASE_URL_UNPOOLED`, or a GitHub Action before promotion), never at request time.
- **Expand → migrate → contract:** a release never contains a migration that the previous release's code can't run against. That keeps instant rollback safe.
- Indexes for every list filter and FK. Run `EXPLAIN ANALYZE` on the seeded 10k-job dataset in Phase 7.
- Backups: Neon PITR (≥ 7 days on the chosen plan) plus a weekly logical dump (`pg_dump`) to separate storage with 90-day retention. **A restore drill before launch and then quarterly.**
- Ledger reconciliation cron (`01-DOMAIN.md` §10) alerts on drift.

## 4. Observability

- **Logs:** pino JSON, fields `level, time, msg, requestId, userId, route, durationMs, status`. Redaction list per SEC-LG-1. Vercel log drain → the chosen log store (e.g. Axiom/Better Stack) with 30-day retention.
- **Errors:** Sentry (server + client) with release tagging from the git SHA and source maps uploaded at build (not served publicly).
- **Health:** `/api/health` (DB ping), watched by an external uptime monitor every 1 min. Alert after 2 failures.
- **Metrics/alerts:** 5xx rate > 1 % over 5 min; p95 API latency > 800 ms over 10 min; cron failure (each cron logs a heartbeat; alert if missed); outbox backlog > 100 or oldest > 30 min; auth failures spike; ledger drift.
- **SLOs:** availability 99.5 %, p95 read < 400 ms. Monthly review.

## 5. Performance

- Server Components for staff lists. Client components only where interactive.
- Studio: dynamic-import `Design3DPreview` (three) and heavy panels. Self-host fonts through `next/font` (already done in `layout.tsx`). Images through `next/image` with explicit sizes. Library photos have thumbnails (already in `public/images/library/*-thumb.jpg`).
- API pagination defaults. No unbounded queries. Use `Promise.all` for independent queries in dashboards.
- Vercel function limits: keep request bodies small (uploads go direct to Blob, which avoids the platform's function body limit), set `maxDuration` on the export/PDF and imposition routes, and check the current Vercel limits for the plan in use.

## 6. Delivery pipeline

```
feature branch → PR → CI (lint, typecheck, unit, integration[PGlite], integration[Postgres], build, e2e, audit, gitleaks, lighthouse)
             → Vercel preview + Neon branch → review + QA
main → Vercel production deploy (migrate step first) → smoke test (health + sign-in + studio load) → monitor 30 min
Rollback: Vercel "Instant Rollback" to the previous deployment (safe because migrations are expand-only)
```
Branch protection on `main`: required checks green, 1 approving review, no force pushes. Releases are tagged `vYYYY.MM.DD-N` with release notes generated from PR titles.

## 7. Operations documentation (deliver in Phase 7)

`RUNBOOK.md`: deploy, rollback, run/repair migrations, restore from PITR and from a dump, rotate each secret, revoke all sessions, disable a feature via flag, handle a stuck outbox, reconcile stock drift, incident response and PDPA breach notification, on-call contacts.
`USER-GUIDE.md`: per-role quick guides and UAT scripts.

## 8. Launch checklist

- [ ] Production env vars set and validated; secrets generated fresh (not reused from preview).
- [ ] Domain + HTTPS + HSTS; email domain SPF/DKIM/DMARC passing.
- [ ] Neon production branch with PITR; first admin created with `admin:create`; demo seed **not** run.
- [ ] Price book, materials, machines, tax rate and company profile entered and reviewed by the business.
- [ ] Cron jobs registered and their first runs observed.
- [ ] Sentry receiving events; uptime monitor and alerts routed to a real person.
- [ ] Restore drill done; runbook reviewed.
- [ ] Release criteria in `04-QUALITY.md` §7 met.
- [ ] Privacy notice and terms live; cookie usage is essential-only (no consent banner needed unless analytics are added).
- [ ] Rollback rehearsed on preview.

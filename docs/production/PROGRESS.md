# Progress

Update this file at the end of every phase: tick tasks, record the gate result (command outputs summarised: test counts, coverage %) and the commit hash.

| Phase | Status | Gate result | Commit |
|---|---|---|---|
| 0 Foundations | complete | `lint`, `typecheck`, `test` and `build` pass. Vitest: 1 file / 1 test. Build: `/` 199 kB first load, middleware 34.5 kB. `npm audit --audit-level=high` exits 0 (4 moderate findings accepted, below). | `7e1f5f2` (tooling, tests, CI); `1d5214d` (rebrand); `4244430` (plan) |
| 1 Database, auth, API skeleton | complete | `lint`, `typecheck`, `test`, `build`, `test:e2e` pass. Vitest: 13 files / 90 tests (unit 6 files, integration 7 incl. DB integrity, auth, HTTP wrapper, route table, auth schema, ops). Coverage over `src/server/**`, `src/lib/**`, `src/env.ts` (schema declarations excluded): 95.2 % lines, 84.3 % branches, 95.7 % functions. Playwright: 12/12 (6 specs × Chromium + iPhone 14 WebKit) incl. axe on landing, sign-up page and sign-in dialog. Build: `/` 213 kB first load (budget 350), auth pages 152 kB. `npm audit --audit-level=high` exits 0 (same 4 moderate dev-only findings). | `6d4cbf7` (schema), `f565292` (auth/API), `09eadc4` (UI, scripts, e2e) |
| 2 Guest studio, gated save/export, My Designs | not started | | |
| 3 Quote, job creation, material check | not started | | |
| 4 Prepress & file approval | not started | | |
| 5 Scheduling & production | not started | | |
| 6 Finishing, dispatch & billing | not started | | |
| 7 Hardening & release candidate | not started | | |

## Decisions & deviations

### Phase 0

- **Dependency pins:** `zod@4.6.7`, `vitest@5.1.2`, `@vitest/coverage-v8@5.1.2`, `sharp@0.35.6` and `postcss@8.5.34` are installed with `--save-exact` as directed. `postcss` is also set as `overrides.postcss` so Next cannot resolve the vulnerable transitive version.
- **Vercel Blob:** held at `@vercel/blob@2.4.0`. Newer releases depend on a `@vercel/oidc` version with a high-severity advisory; revisit when a patched release exists.
- **Audit findings:** `npm audit --audit-level=high` exits 0. Four moderate findings remain, all in the dev-only `drizzle-kit@0.31.11` codegen chain:
  - `esbuild`: dev server request/response disclosure; only used by local `drizzle-kit` tooling, not shipped.
  - `@esbuild-kit/core-utils`: depends on the affected `esbuild`; codegen-only.
  - `@esbuild-kit/esm-loader`: depends on the affected core-utils; codegen-only.
  - `drizzle-kit`: pulls the esbuild loader; CLI-only. npm’s suggested fix is a major downgrade to `0.18.1`, which would break the planned Drizzle workflow. Revisit during Phase 1 dependency review.
- **CI actions:** workflow actions use release tags rather than pinned commit SHAs. This is a temporary deviation from SEC/SC-1; pin SHAs during Phase 7 hardening.
- **Integration CI:** the Postgres job passed `--passWithNoTests` because Phase 0 only shipped the harness. Removed in Phase 1.
- **Theme bootstrap:** the pre-paint appearance script is still inline, but now receives the middleware nonce via `headers()` and plain `<script nonce>`, avoiding `dangerouslySetInnerHTML`. This makes the root layout dynamic; the app was already middleware-driven and `/` is forced dynamic at build.
- **Legacy strict-index/a11y fixes:** fixed with targeted non-null assertions and `// TODO(phase-0)` notes rather than a mass refactor. The auth dialog backdrop became a real button; labels were associated with their inputs; the studio text editor moved blur/key handling to the editable regions.
- **Playwright:** Chromium and mobile WebKit projects plus the sample axe landing-page spec exist, but `npm run test:e2e` is not part of the Phase 0 gate (required from Phase 2). *Correction (Phase 1 review):* the spec had never run, because the browsers weren't installed. Once they were, mobile WebKit failed axe on the landing page. That is fixed in Phase 1, and e2e is part of the gate from Phase 1 onward.
- **ESLint ignores:** `.agents/**` (vendored skill docs) and generated `next-env.d.ts` are ignored; application and test code remain fully linted.

### Phase 1

Implemented by Claude Code (opencode's free quota ran out after the schema draft; the user chose to have Claude Code finish with the same plan and gates). Single-tenant schema confirmed: customers create their own designs; this is not multi-tenant SaaS.

- **Database driver:** `pg` (node-postgres) for Neon/Postgres in place of `postgres`/`@neondatabase/serverless`. Drizzle's node-postgres driver supports interactive transactions, which the services need; Neon accepts standard Postgres connections. Local dev, tests and e2e use PGlite 0.6.2 with the `btree_gist` contrib, so the EXCLUDE constraint for overlapping schedule slots runs everywhere.
- **`APP_ENV`** (`local|test|e2e|preview|production`, derived from `VERCEL_ENV`/`NODE_ENV` when unset). `NODE_ENV=production` alone can't separate a Vercel preview or an e2e `next start` from production. Strict checks (secrets ≥ 32 chars, real DB/blob/email drivers, no `ALLOW_DEMO_SEED`) apply to preview/production as planned; the demo-seed ban applies to production only. Empty values (`KEY=`) count as unset.
- **Provisioning after sign-up isn't atomic with user creation.** Better Auth runs `databaseHooks.user.create.after` after its transaction commits. `ensureProvisioned` is idempotent (`pg_advisory_xact_lock` per user) and `loadActor` re-runs it for users with no roles, so a crash in between heals on the next request. Recorded in 05-SECURITY §3.
- **Sign-up reveals whether an email is registered** (Better Auth 422 `USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL`). Accepted: auto sign-in at Export needs it. Mitigated by 5 sign-ups/hour/IP. Recorded in 05-SECURITY §3.
- **Rate limits** use Better Auth's database storage (`rate_limit` table), so they hold across serverless instances without Upstash. `APP_ENV=e2e` multiplies the limits by 50 so e2e runs don't trip them.
- **Auth tables** are hand-written Drizzle tables, not generated by the Better Auth CLI. `tests/integration/auth-schema.test.ts` compares them with `getSchema()` from the installed Better Auth version (type, nullability, uniqueness, FKs, no unknown required columns) and was mutation-checked.
- **Seed:** `scripts/seed-demo.ts` serves local, e2e and previews (`DEMO_PASSWORD`, default `orbix-demo-password`); there is no separate `seed-e2e.ts` (03-TESTING §2), and the unused `E2E_PASSWORD` env var was removed. The seed refuses `APP_ENV=production` always, and refuses `NODE_ENV=production` or a real Postgres unless `ALLOW_DEMO_SEED=true`. Staff and the CLI admin are inserted directly with Better Auth's `hashPassword`, so the sign-up hook doesn't add a `customer` role to staff. Tests sign in as seeded users through the real handler.
- **Price book data:** version 1 stores process costs (plates, ink/kg, clicks, cartons, media waste) in `price_book_versions.data`. Stocks, inks, finishing and product rules live in their own tables. Phase 3 may reshape `data` when the pricing engine lands.
- **Scripts** run with `tsx --conditions=react-server`, so `server-only` modules import outside Next.
- **UI:** the client-side role switcher (navbar "View demo as", landing workspace tiles, footer links, customer-portal one-click login, staff-portal role tabs) is gone. Role comes from `GET /api/v1/me` and is mapped to the legacy UI role (`src/lib/session.ts`). Staff portal tabs are limited to the views the user's roles allow; sales/production/finishing/dispatch see "Operations". The staff portal and customer portal still show client-side demo data until Phases 3–6 move them to the API. Guests opening My Orders still see the demo orders under the sign-in banner; Phase 2/3 replaces this.
- **Coverage scope widened:** Phase 0 measured only `domain/`, `services/` and `client/`, which left auth, HTTP and ops code out of the "overall ≥ 75 %" gate. It now covers all server code and shared libs. Drizzle schema files are excluded (their lazy FK callbacks count as uncovered functions); `db-integrity` and `auth-schema` tests check them instead.
- **E2E** runs with `reducedMotion: "reduce"` so axe checks the settled UI, including scroll-revealed landing sections that sat at opacity 0 before. That exposed pre-existing contrast failures (small `slate-400` labels, `amber-600` text, dim text on the dark pipeline card). They are fixed with one-step colour-token changes; the layout is unchanged.
- **Auth UI strings** live in `src/data/authTranslations.ts` (EN/BM/中文), not the main translations type.
- **Follow-ups (not built):** `translations.ts` `brandName` still says "CetakPro Malaysia" (unused by the new auth UI); localStorage keys keep the `cetakpro_` prefix to preserve existing users' drafts.

## Blockers
None.

## Quarantined / flaky tests
(None.)

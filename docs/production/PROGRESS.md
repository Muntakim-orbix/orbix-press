# Progress

Update this file at the end of every phase: tick tasks, record the gate result (command outputs summarised: test counts, coverage %) and the commit hash.

| Phase | Status | Gate result | Commit |
|---|---|---|---|
| 0 Foundations | complete | `lint`, `typecheck`, `test` and `build` pass. Vitest: 1 file / 1 test. Build: `/` 199 kB first load, middleware 34.5 kB. `npm audit --audit-level=high` exits 0 (4 moderate findings accepted, below). | `7e1f5f2` (tooling, tests, CI); `1d5214d` (rebrand); `4244430` (plan) |
| 1 Database, auth, API skeleton | not started | | |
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
- **Integration CI:** the PGlite/Postgres jobs currently pass `--passWithNoTests` because Phase 0 only ships the harness. Remove both flags in Phase 1 when integration tests land.
- **Theme bootstrap:** the pre-paint appearance script is still inline, but now receives the middleware nonce via `headers()` and plain `<script nonce>`, avoiding `dangerouslySetInnerHTML`. This makes the root layout dynamic; the app was already middleware-driven and `/` is forced dynamic at build.
- **Legacy strict-index/a11y fixes:** fixed with targeted non-null assertions and `// TODO(phase-0)` notes rather than a mass refactor. The auth dialog backdrop became a real button; labels were associated with their inputs; the studio text editor moved blur/key handling to the editable regions.
- **Playwright:** Chromium and mobile WebKit projects plus the sample axe landing-page spec exist, but `npm run test:e2e` is not part of the Phase 0 gate (required from Phase 2).
- **ESLint ignores:** `.agents/**` (vendored skill docs) and generated `next-env.d.ts` are ignored; application and test code remain fully linted.

## Blockers
None.

## Quarantined / flaky tests
(None.)

# Agent instructions: ORBIX Press

You are implementing the production plan in `docs/production/`. Read all of `00-OVERVIEW.md` … `06-PRODUCTION-READINESS.md` before writing code, then work the phases in `02-PHASES.md` **in order**.

## Working rules

1. **Branch:** work on `feat/production-platform` (Phase 0 creates it). Commit locally after each meaningful step. The last commit of each phase starts with `Phase N:`. End every commit message with:
   `Co-Authored-By: opencode <noreply@opencode.ai>`
2. **Never:** `git push`, force-push, rebase/reset published history, deploy (`vercel …`), or change git config.
3. **Secrets:** never read, print, copy or modify `.env.local` or any `.env*` file other than `.env.example`. Never hard-code credentials. External services (Neon, Vercel Blob, Resend, Sentry, Upstash) are reached only through adapters whose local/test drivers need no credentials.
4. **Don't delete or rewrite:** `archive/`, `output/`, `tmp/`, `onboarding-demo/`, `docs/IMPLEMENTATION_PLAN.md`, `docs/SECURITY_REVIEW.md`, `docs/DESIGN_DIRECTION.md`. Other branches (`main`, `production-app`, `press-erp-crm`) are reference only: `git show <branch>:<path>`. Never check them out or merge them.
5. **Gates are real:** run the phase gate commands and read their output. Do not skip, `.only`, delete or weaken tests, lower coverage thresholds or add `eslint-disable`/`@ts-ignore` to get green. If a gate cannot pass after a genuine effort, stop, write the blocker in `docs/production/PROGRESS.md` → Blockers, commit what is green, and end with a summary.
6. **Libraries:** check APIs against the **installed** version (read `node_modules/<pkg>/package.json`, its types and README) instead of relying on memory. Pin new dependencies with `npm install <pkg>@<version>` and commit the lockfile.
7. **Preserve the product:** keep the existing visual design (studio, landing, `studio.css`, `globals.css`), the EN/BM/中文 translations and the ORBIX branding. Refactor large components only where a task touches them.
8. **Keep the plan current:** after each phase update `docs/production/PROGRESS.md` (status, gate summary with test counts/coverage, commit hash, decisions & deviations).
9. **Scope:** build what the plan specifies. Record ideas outside it under "Decisions & deviations" as follow-ups instead of building them.

## Commands

```
npm run dev            # local app
npm run lint && npm run typecheck && npm run test && npm run build    # phase gate
npm run test:e2e       # from Phase 2
npm run db:generate    # after schema changes
```

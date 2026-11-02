# Security review — 2 November 2026

## Implemented

- Random 256-bit opaque sessions; only SHA-256 session digests stored server-side. Eight-hour absolute expiry. HttpOnly, SameSite=Strict cookies; Secure in production. Logout invalidates session; account disable invalidates all its sessions.
- Salted scrypt password hashes. Individual identities, no browser role switch. Demo identities disabled in production by default.
- Server authorization on every operation. Ownership filters on customer reads/writes; staff-only CRM, production inventory, accounts/admin financial visibility, admin-only access controls/audit.
- JSON-only mutations, same-origin Origin checks, bounded payload and fields, color allowlist, numeric bounds, server-owned totals, immutable order snapshots, approval gate, sequential transitions, duplicate-payment prevention and non-negative inventory.
- API no-store headers. CSP, frame denial, MIME sniffing denial, restrictive device permissions and referrer policy. No arbitrary HTML rendering or user-supplied external assets.
- No export/download endpoint. Watermarked proofs, application print suppression. This prevents application-supported exports, not screenshots or inspection of browser-visible content.
- Patched transitive PostCSS via a direct dependency reference override; npm reported zero known vulnerabilities after installation.

## Demo role switcher

The sign-in screen was replaced by a **View as** menu at the product owner's request. `GET /api/session/role` lists active accounts (id, name and role only), and `PUT /api/session/role` issues a normal HttpOnly session for the chosen account after the same-origin check. Every API call is still authorized by that account's role. Both endpoints return 404 unless demo mode is on (development, or `PRESS_ENABLE_DEMO=true` in production). With demo mode on, anyone who can reach the site can act as any role, including admin. That is acceptable only for fake demo data; real deployments need provisioned identity and must leave demo mode off. The password sign-in and password-change APIs remain for that future and are covered by the regression suite.

## Multi-tenant SaaS (phase 3) · removed

The SaaS layer below was removed on 2 November 2026; its source is archived in `archive/saas-snapshot-2026-11-02.tar.gz`. Kept from it: team invites with one-time passwords and password change with session revocation, both covered by the regression suite. The notes are kept for when multi-tenancy returns.

- Tenant isolation is structural. Records live in a per-workspace object, `space(user)` is the only way routes reach them, and IDs from another workspace resolve to "not found". User management is limited to the administrator's own workspace, and invites cannot create owners or reuse an existing email.
- The platform owner has no workspace. `/api/workspace` refuses owner sessions, and `/api/platform` returns only workspace metadata and counts. Tenant administrators get 403 from every platform action.
- Module gating is enforced on the server for reads and mutations (403 with the module name), and the core module cannot be disabled. Disabling a module never deletes records.
- Suspending a workspace revokes its sessions. Suspended or expired-trial workspaces fail authentication, and sign-in reveals the status only after a correct password.
- Passwords: sign-up and changes require 10–256 characters. A change revokes the account's other sessions. Temporary passwords are random 72-bit values returned once and stored only as scrypt hashes.
- Sign-up shares the production gate with demo sign-in and is limited to 20 new workspaces per hour per process. This is not a substitute for CAPTCHA, email verification or distributed rate limiting.
- Remaining before real tenants: persistent tenant-scoped storage with row-level isolation, email verification and delivery, owner MFA, payment-provider billing, data export and deletion on request, per-tenant backups and a formal penetration test.

## ERP expansion (phase 2)

- One access map ([src/lib/erp-model.ts](../src/lib/erp-model.ts)) defines who may read each module; [src/lib/erp.ts](../src/lib/erp.ts) re-checks roles on every mutation. Salary, payroll and employee records are not sent to production, designer or client sessions. Expenses go only to accounts and admin. The new HR role receives no orders, CRM, stock or expense data.
- Payroll enforces segregation of duties: the preparer cannot approve, approval and payment are limited to accounts and admin, edits are draft-only, and each month can be paid once.
- All amounts, totals, payroll lines and stock balances are computed on the server. Options are matched against allowlists, dates and periods are format-checked, and money is bounded and rounded. Purchase orders reject duplicate lines and can be received once. Stock movements reject negative balances, and material draw is checked in full before any stock changes.
- The regression suite covers these rules (see README). Statutory payroll rates are estimates, not compliance logic.

## Verification

Final TypeScript check and production build passed after the dependency patch and final source changes. The expanded integration suite also passed against the final production build with demo accounts explicitly enabled. API integration checks passed for login failure/success, HttpOnly/SameSite, unauthenticated requests, client-to-client isolation, unauthorized role operations, cross-origin requests, quantity validation, server pricing, approval prerequisite, role-specific advancement, duplicate payment, negative stock denial, password-hash redaction, account/session revocation, logout and throttling.

Initial browser QA was unavailable. During the subsequent UI refinement, native Chrome checks verified light/dark desktop layouts, the 390 × 844 responsive studio, 2D/3D modes, undo, command navigation, and unsaved-change dialog focus containment. This is not a complete real-device or screen-reader audit. Browser sign-in testing exposed a localhost/127.0.0.1 origin mismatch; the check now uses the actual request Host and protocol, and API regressions send same-origin browser headers by default. Session expiry is enforced in code, but the integration suite does not wait eight hours to test it.

## Remaining production requirements

Temporary process memory is intentionally unsuitable for multi-instance deployments, durable records or real customer use. Rate limits are per email/process, not a distributed anti-abuse service. Demo identities share a public test password. No recovery/MFA, customer onboarding, external ERP integration, gateway settlement, durable audit storage or secure production artwork pipeline is configured. CSP permits inline scripts/styles for the current Next.js shell and development eval; move to nonce-based scripts and remove eval for production hardening. Establish tenant isolation and formal deployment security review when a real ERP and database are selected.

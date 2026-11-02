# The Press — implementation plan

Written before implementation, 2 November 2026.

1. Replace the crowded demo entry point with a focused workspace: clients get Studio, Designs and Orders; staff get an ERP/CRM navigation with permissions per department. Use responsive Tailwind layouts, explicit light/dark modes and a large, distraction-free canvas.
2. Keep Next.js as the ERP application shell. Add server-owned, temporary in-memory repositories for users, sessions, designs, orders, inventory, CRM and audit events. Restart clears changes. Repository boundaries allow later database/ERP integration.
3. Individual logins: client, designer, production, accounts and admin. Use salted scrypt passwords, random opaque session tokens, HttpOnly/SameSite cookies, expiry, logout invalidation and throttling. Roles come only from the server. Demo credentials are explicitly development-only; block seeded accounts in production unless enabled.
4. Authorize every API operation. Clients may access only their own designs/orders, designers review artwork, production advances approved jobs, accounts records payments, admin manages users and all workflows. CRM is staff-only, financial records accounts/admin only. Validate inputs and compute prices on the server.
5. Design workflow: choose product/template, edit text and colors, front/back, zoom and full-screen, save privately, inspect with Three.js, then submit an order. No design-download/export route or controls. Browser-visible artwork can still be captured; do not promise DRM.
6. ERP workflow: review → printing → finishing → quality check → dispatched → delivered. Require approval before printing. Create invoice with each order; prevent duplicate payment and invalid stage transitions. Inventory adjustments cannot produce negative stock; CRM notes and all mutations are audited.
7. Verify TypeScript/build and exercise authentication, session expiry/logout, cross-client isolation, role denial, input validation, ordering, review/production and billing through API integration tests. Document security findings and temporary-storage limitations.

## Phase 2 — press ERP expansion (2 November 2026)

8. Model the press's real stock: paper and board, wide-format media, inks and toners, plates, finishing, packaging and maintenance supplies, with SKU, location, reorder level, weighted-average cost and a movement ledger. Jobs draw materials from a per-product bill of materials when they enter Printing; short stock or an unavailable press blocks the transition atomically.
9. Purchasing: suppliers and purchase orders with server-computed totals. Receiving adds stock and raises an unpaid supplier bill; receiving or cancelling happens once.
10. Equipment: an asset register with status, impressions and service intervals, plus maintenance logs that post costs to expenses.
11. People: a new `hr` role; employee records, departments, and leave with balance checks.
12. Payroll: one run per month, draft → approved → paid. HR prepares, a different person in accounts/admin approves and pays (segregation of duties). Malaysian statutory deductions are simplified, clearly labelled estimates. Paid runs post salary and employer-contribution expenses.
13. Expenses: categorised ledger, bills vs paid, and a monthly profit and loss against invoiced sales. Accounts/admin only.
14. Least privilege: a single access map drives both API reads and navigation; salary data is limited to HR, accounts and admin. Every mutation is validated and audited. The regression suite covers each rule.

## Phase 3 — multi-tenant SaaS (2 November 2026) · removed

Removed later the same day at the product owner's request: the app is a single print company again, every module is available and access is by role only. The full phase-3 source is preserved in `archive/saas-snapshot-2026-11-02.tar.gz` for when multi-tenancy returns. The original plan follows for reference.

15. Every print company is a tenant workspace; all business records sit under its ID, and each API call resolves the caller's workspace from the session. A platform `owner` role belongs to no workspace and manages tenants only.
16. A module catalogue: Design is core and always on; CRM and the ERP modules (inventory and purchasing, equipment, HR and payroll, finance) can be switched on or off per workspace. Navigation, API reads and API mutations all check the workspace's modules. Switching a module off keeps its records.
17. Owner console: create workspaces, toggle modules, activate, suspend, extend trials, reset administrator passwords, and audit platform actions. It shows usage metadata only.
18. Self-service, design-only 14-day trial sign-up; team invites with one-time passwords; password change; module requests from workspace administrators.
19. Regression tests for tenant isolation, module gating, suspension and onboarding. Production readiness still requires persistent tenant-scoped storage, a billing gateway, email delivery for invites and resets, and MFA for the owner.

## Security acceptance checks
- No credentials, tokens or business records in localStorage; only appearance preference.
- Unauthenticated API calls return 401; unauthorized operations return 403.
- Reject cross-origin mutations and oversized/malformed requests; no client-controlled prices or roles.
- No raw password responses, design export endpoint, arbitrary HTML or external image injection.
- Private responses are no-store. Add clickjacking, MIME-sniffing and referrer headers.
- Production follow-up: persistent database and sessions, managed secret provisioning, password recovery/MFA, TLS, backups, distributed rate limits, monitoring and formal tenant isolation before real customer deployment.

# 05 · Security

Baseline: **OWASP ASVS 4.0 Level 2** for authentication, session management, access control, input validation, file handling, API and configuration. Each requirement below has an ID. Tests reference these IDs in their names (e.g. `it('SEC-AZ-3: returns 404 for another customer\'s job')`).

## 1. Threat model

**Assets:** customer designs and uploads (business IP); customer PII (names, emails, phones, addresses); quotes, prices, cost and margin data (commercially sensitive); invoices and payments; stock and schedule integrity; staff accounts (especially admin); proof decisions (contractual sign-off).

**Actors:** anonymous visitor; customer; staff by role; admin; external attacker; malicious insider (staff exceeding their role); compromised dependency.

**Trust boundaries:** browser ↔ Next.js API; API ↔ Postgres; API ↔ Blob storage (signed URLs); email links (proof tokens, verification, reset) crossing into untrusted inboxes; cron callers; file contents (untrusted parser input).

| STRIDE | Threat | Primary controls |
|---|---|---|
| Spoofing | Credential stuffing, session theft, forged proof approval | Better Auth rate limits, generic auth errors, HttpOnly/Secure cookies, hashed single-use proof tokens recording name + IP, optional 2FA for staff (follow-up) |
| Tampering | Changing prices/quantities client-side, editing another user's design, forged state transitions | Server-side pricing, ownership in queries, state machine guards, optimistic versions, CSRF/Origin checks |
| Repudiation | "I never approved that proof", "who changed the stock?" | Append-only `audit_log`, proof decision evidence, `job_events` |
| Information disclosure | IDOR on jobs/designs/invoices, cost data to customers, blob URLs guessed, stack traces | 404 for foreign resources, DTO mapping + `money.read`, private blobs with short signed URLs, error envelope without internals |
| Denial of service | Upload/PDF bombs, export abuse, brute force | Size/page/pixel caps, parse timeouts, rate limits, pagination caps, guest data kept client-side |
| Elevation of privilege | A customer calling staff APIs, a role self-assigning roles, CSS/HTML injection in designs | Permission matrix in services, only admin grants roles (audited), strict design-document schema, CSP |

## 2. Requirements

### Authentication (SEC-AU)
- **AU-1** Better Auth email/password. Passwords 10–128 chars. Reject the top common passwords (bundle a 10k list) and, if `HIBP_ENABLED=true`, check Have I Been Pwned with the k-anonymity range API.
- **AU-2** Generic messages for sign-in failure, sign-up with an existing email and password reset ("If an account exists, we've sent an email").
- **AU-3** Rate limits: sign-in 5/min per IP+email and 20/hour per IP; sign-up 5/hour per IP; reset 3/hour per email. Responses are 429 with `Retry-After`.
- **AU-4** Email verification required before quote acceptance, proof approval and any staff role use.
- **AU-5** Password change and reset revoke all other sessions.
- **AU-6** Staff sensitive actions (role grants, price book publish, invoice void, settings) require a session fresher than 15 min (Better Auth fresh-session check). Otherwise the user re-enters their password.
- **AU-7** No default/seeded accounts in production. `admin:create` is the only bootstrap.

### Sessions (SEC-SE)
- **SE-1** Cookies: `HttpOnly`, `Secure` (prod), `SameSite=Lax`, `Path=/`, `__Secure-` prefix in prod. Sessions are stored server-side and revocable.
- **SE-2** Expiry 7 days with rolling refresh. Staff sessions are 12 h absolute (configure per role in the session hook).
- **SE-3** Sign-out invalidates the server session. Disabling a user revokes all their sessions immediately.

### Access control (SEC-AZ)
- **AZ-1** Deny by default. Every `/api/v1` route declares a permission and is listed in the route table (completeness test, `03-TESTING.md` §4).
- **AZ-2** Ownership is enforced in SQL (`WHERE customer_id = $actor`). Never fetch then compare in JS only.
- **AZ-3** Foreign resources return 404, not 403, to avoid existence leaks. Staff-area pages for missing permissions show a 403 page.
- **AZ-4** Cost/margin fields are only serialised for `money.read`. Customers only see their own sell prices.
- **AZ-5** Roles are granted and revoked only by admin, audited, and cannot be self-modified. The last active admin can't be removed.
- **AZ-6** Server Components that render protected data call the same service functions (with the actor). No direct DB reads in pages.

### Input, output and injection (SEC-IN)
- **IN-1** Every request body, query and route param is parsed with Zod `.strict()`. Reject unknown keys and prototype-pollution keys (`__proto__`, `constructor`, `prototype`).
- **IN-2** Design document rules from `01-DOMAIN.md` §2 (CSS-value grammar, URL scheme allowlist, size limits).
- **IN-3** No `dangerouslySetInnerHTML` anywhere (lint rule `react/no-danger` as error). Emails are rendered with escaped templates.
- **IN-4** All SQL goes through Drizzle query builders or `sql` tagged templates with parameters. No string-concatenated SQL.
- **IN-5** Body size limits: JSON 1 MB (designs 2 MB). Files only go through signed client uploads.

### Files and documents (SEC-FI)
- **FI-1** Allowed types: PDF, PNG, JPEG, WebP, verified by magic bytes server-side. Extensions and client MIME types are ignored. No SVG or HTML.
- **FI-2** Limits: PDF ≤ 100 MB and ≤ 64 pages; images ≤ 50 MB and ≤ 120 MP. Decompression and parse run with a timeout (10 s) and memory guard; exceeding them → fail, file deleted.
- **FI-3** Blob storage is private. Downloads use signed URLs ≤ 5 min with `Content-Disposition: attachment; filename="<sanitised>"` and the correct `Content-Type`. Blob keys are random UUID paths, never user filenames.
- **FI-4** Original filenames are sanitised (allowlist `[A-Za-z0-9._ -]`, ≤ 100 chars) and used only for display/download names.
- **FI-5** Uploads are attributed to a signed-in user (guests never upload to the server, ADR-5) and are counted against a per-user quota (default 2 GB).

### CSRF, CORS and headers (SEC-HD)
- **HD-1** Non-GET API requests require `Content-Type: application/json` (except Better Auth's own endpoints) and an `Origin` that matches `APP_URL`. No CORS headers are emitted (same-origin only).
- **HD-2** Headers: `Content-Security-Policy` with a per-request nonce, `default-src 'self'`, `img-src 'self' blob: data: <blob-host>`, `connect-src 'self' <blob-host> <sentry-host>`, `frame-ancestors 'none'`, `base-uri 'self'`, `form-action 'self'`, `object-src 'none'`; `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`; `X-Content-Type-Options: nosniff`; `Referrer-Policy: strict-origin-when-cross-origin`; `Permissions-Policy: camera=(), microphone=(), geolocation=()`; `Cross-Origin-Opener-Policy: same-origin`.
- **HD-3** API responses set `Cache-Control: no-store`. Authenticated pages are not cached by the CDN.

### Tokens and secrets (SEC-TK)
- **TK-1** Proof links, verification and reset tokens: ≥ 256-bit random, only the SHA-256 is stored, compared in constant time, with expiry and single use.
- **TK-2** Secrets come only from environment variables validated at boot. `.env*` files are never committed (gitleaks in CI). `BETTER_AUTH_SECRET` ≥ 32 bytes. Rotation is documented in the runbook.
- **TK-3** `CRON_SECRET` bearer for cron routes, compared in constant time.

### Business logic (SEC-BL)
- **BL-1** Prices, taxes, totals, stock quantities and invoice numbers are computed only on the server. Client-sent values are ignored.
- **BL-2** State transitions only happen through the state machine. Approval locks the artwork. Paid/issued invoices are immutable except through void/payment.
- **BL-3** Idempotency keys on payment recording and quote acceptance.
- **BL-4** Rate limits on export (20/h/user), quote creation (30/h/user), uploads (100/h/user) and proof decisions (10/h/token).

### Logging, monitoring and privacy (SEC-LG / SEC-PR)
- **LG-1** Structured logs with request id, user id and route. **Never** log passwords, tokens, cookies, full emails in error paths, or file contents. Use a redaction list in the logger config.
- **LG-2** Security events (failed sign-ins, 403s, rate-limit hits, role changes, overrides, voids) are logged at `warn`, and Sentry alerts on spikes.
- **LG-3** The audit log is append-only (DB grants) and retained 7 years for financial entries (Malaysian record-keeping); review with accounts.
- **PR-1** Malaysia **PDPA 2010 (as amended 2024)**: a privacy notice at sign-up; collect only the data needed; customers can export their data (JSON) and request deletion (anonymise PII, keep financial records); breach notification procedure in the runbook; data processor list (Vercel, Neon, Resend, Sentry) documented. Pick Neon/Vercel regions close to Malaysia (Singapore) and document cross-border transfer.
- **PR-2** Sentry: `sendDefaultPii: false`, scrub request bodies.

### Supply chain (SEC-SC)
- **SC-1** Lockfile committed; `npm ci` in CI; `npm audit --audit-level=high` gate; Dependabot (weekly, grouped) for npm and GitHub Actions; actions pinned to SHAs.
- **SC-2** New dependencies must be justified in the PR (maintained, licence compatible, size). Prefer the platform/existing libs.

## 3. Known, accepted limitations

- Gating export behind sign-in is a business control, **not DRM**. Anything rendered in the browser can be screenshotted or extracted with DevTools. The server-side gate protects storage, history and the print-ready PDF assembly.
- Guest drafts are stored unencrypted in the browser's IndexedDB on that device. The UI says so ("saved on this device").
- Proof approval by token link proves possession of the email link, not identity. Signed-in approval is preferred, and the evidence (name typed, IP, time) is recorded.
- **Sign-up reveals whether an email is registered.** Better Auth 1.7 answers a duplicate sign-up with `422 USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL`. This can't be hidden without dropping auto sign-in, and a guest who signs up at Export must get their file straight away (Phase 2). Mitigation: 5 sign-ups per hour per IP (AU-3). Sign-in failures and password-reset requests stay generic and are tested (`tests/integration/auth.test.ts`, `tests/e2e/auth.spec.ts`).
- **Account provisioning runs just after the user row commits, not in the same transaction.** Better Auth runs `databaseHooks.user.create.after` after commit. `ensureProvisioned` is idempotent (advisory lock), and `loadActor` re-runs it for any user who has no roles, so a crash between the two steps heals on the next request.

## 4. Incident response (summary; full version in RUNBOOK.md)

Detect (Sentry/alerts) → triage severity → contain (revoke sessions, rotate secrets, disable the affected route with a feature flag) → eradicate → recover → notify (PDPA: notify the Commissioner and affected customers as required) → post-mortem within 5 working days.

## 5. Pre-launch security checklist (Phase 7)

- [ ] Authz matrix test green; route-table completeness test green.
- [ ] Manual IDOR sweep: for each `/api/v1` resource, swap ids between two customers and between staff roles.
- [ ] CSRF: replay mutations from a foreign origin and with `text/plain` → rejected.
- [ ] Header scan (securityheaders.com or `curl -I`) matches HD-2; CSP has no `unsafe-inline` for scripts.
- [ ] File upload abuse cases from `03-TESTING.md` §6 charter 4.
- [ ] Rate limits verified for AU-3 and BL-4.
- [ ] Secrets: gitleaks over the full git history; there are no secrets in the client bundle (`grep` the `.next/static` output for env var names/values).
- [ ] Error pages and API errors leak no stack traces or SQL in production mode.
- [ ] Cookie flags verified in production build over HTTPS.
- [ ] Dependency audit clean or documented.
- [ ] Backups: restore drill done.
- [ ] `SECURITY-REPORT.md` written: scope, method, findings (severity, status), residual risks.

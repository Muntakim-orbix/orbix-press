import "server-only";
import { emailNotVerified, forbidden } from "@/server/http/errors";
import { can, type Permission, type Scope, type Subject } from "./permissions";

/**
 * Deny by default (SEC-AZ-1). Returns the granted scope so the caller can filter
 * its query: with `own`, the service MUST restrict rows to the actor's customer
 * account in SQL (SEC-AZ-2), never by filtering results afterwards.
 */
export function assertCan(subject: Subject, permission: Permission): Scope {
  const scope = can(subject, permission);
  if (!scope) throw forbidden();
  return scope;
}

/** SEC-AU-4: ordering and proof approval require a verified email address. */
export function assertVerified(subject: { emailVerified: boolean }): void {
  if (!subject.emailVerified) throw emailNotVerified();
}

/**
 * Typed application errors. Services throw these; the HTTP layer maps them to the
 * envelope `{ error: { code, message, details? } }`. Anything else becomes INTERNAL
 * with a generic message, so internals never leak (SEC-IN, 02-PHASES.md Phase 1 §7).
 */

export const ERROR_STATUS = {
  VALIDATION: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  EMAIL_NOT_VERIFIED: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  DESIGN_LOCKED: 409,
  GONE: 410,
  PAYLOAD_TOO_LARGE: 413,
  UNSUPPORTED_MEDIA_TYPE: 415,
  RATE_LIMITED: 429,
  INTERNAL: 500,
} as const;

export type ErrorCode = keyof typeof ERROR_STATUS;

export class AppError extends Error {
  readonly code: ErrorCode;
  readonly details: unknown;

  constructor(code: ErrorCode, message: string, details?: unknown) {
    super(message);
    this.name = "AppError";
    this.code = code;
    this.details = details;
  }

  get status(): number {
    return ERROR_STATUS[this.code];
  }
}

export const unauthorized = (message = "Sign in to continue.") =>
  new AppError("UNAUTHORIZED", message);
export const forbidden = (message = "You don't have permission to do that.") =>
  new AppError("FORBIDDEN", message);
/** Also used for resources owned by someone else, so existence isn't leaked (SEC-AZ-3). */
export const notFound = (message = "Not found.") => new AppError("NOT_FOUND", message);
export const conflict = (message: string, details?: unknown) =>
  new AppError("CONFLICT", message, details);
export const validation = (message: string, details?: unknown) =>
  new AppError("VALIDATION", message, details);
export const emailNotVerified = () =>
  new AppError("EMAIL_NOT_VERIFIED", "Verify your email address to continue.");

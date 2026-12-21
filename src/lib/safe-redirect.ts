/**
 * Only same-site paths may be used as a post-sign-in destination: "/studio" yes,
 * "https://evil.example", "//evil.example" and "/\\evil.example" no (open redirect).
 */
export function safeNextPath(value: string | string[] | undefined, fallback = "/"): string {
  const next = Array.isArray(value) ? value[0] : value;
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return fallback;
  if (/[\u0000-\u001f]/.test(next)) return fallback;
  return next;
}

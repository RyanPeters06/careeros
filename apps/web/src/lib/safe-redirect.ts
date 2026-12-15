/**
 * Returns `next` only if it is a same-origin relative path, otherwise "/".
 * Prevents open redirects through the `next` query parameter.
 */
export function safeRedirectPath(next: string | null | undefined): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return "/";
  return next;
}

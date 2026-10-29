// Only allow same-site relative paths after login, to prevent open redirects.
export function safeNextPath(next: string | null | undefined): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) {
    return "/app";
  }
  return next;
}

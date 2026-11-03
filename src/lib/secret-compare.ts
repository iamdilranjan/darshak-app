import "server-only";

import { createHash, timingSafeEqual } from "node:crypto";

// Compares secrets in constant time (hashing first so lengths don't leak either).
export function sameSecret(given: string, expected: string) {
  const a = createHash("sha256").update(given).digest();
  const b = createHash("sha256").update(expected).digest();
  return timingSafeEqual(a, b);
}

// For cron routes: "Authorization: Bearer $CRON_SECRET".
export function cronAuthorized(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  return sameSecret(request.headers.get("authorization") ?? "", `Bearer ${secret}`);
}

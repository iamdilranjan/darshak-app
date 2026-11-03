import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/lib/supabase/database.types";

// Per-person limits, counted in the database so they hold across server instances.
export const LIMITS = {
  chat: { limit: 20, windowSeconds: 60 },
  connectorTest: { limit: 20, windowSeconds: 600 },
  connectorRun: { limit: 30, windowSeconds: 3600 },
  invite: { limit: 20, windowSeconds: 86400 },
  automationTest: { limit: 10, windowSeconds: 3600 },
  aiKey: { limit: 10, windowSeconds: 3600 },
  share: { limit: 50, windowSeconds: 86400 },
} as const;

export type Bucket = keyof typeof LIMITS;

export const RATE_LIMITED = "You're doing that too often. Please wait a few minutes and try again.";

// True while the signed-in person is within the limit; each call counts as one try.
export async function withinLimit(supabase: SupabaseClient<Database>, bucket: Bucket): Promise<boolean> {
  const { limit, windowSeconds } = LIMITS[bucket];
  const { data, error } = await supabase.rpc("take_rate_limit", { p_bucket: bucket, p_limit: limit, p_window_seconds: windowSeconds });
  // If the check itself fails, refuse rather than let unlimited calls through.
  return !error && data === true;
}

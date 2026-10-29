import { syncDataset } from "@/lib/connectors/sync";
import { createAdminClient } from "@/lib/supabase/admin";

export const maxDuration = 300;

// How stale a connected report may get before the cron refreshes it.
const STALE_MS = 50 * 60_000;
const BATCH = 25;

// Keeps live reports fresh even when nobody has them open. Vercel Cron calls
// this with "Authorization: Bearer $CRON_SECRET" (see vercel.json).
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = createAdminClient();
  const cutoff = new Date(Date.now() - STALE_MS).toISOString();
  const { data, error } = await supabase
    .from("datasets")
    .select("id")
    .neq("source->>kind", "upload")
    .or(`synced_at.is.null,synced_at.lt.${cutoff}`)
    .order("synced_at", { ascending: true, nullsFirst: true })
    .limit(BATCH);
  if (error) return Response.json({ error: error.message }, { status: 500 });

  let changed = 0;
  const failed: string[] = [];
  for (const { id } of data) {
    try {
      if ((await syncDataset(supabase, id)).changed) changed++;
    } catch {
      failed.push(id);
    }
  }
  return Response.json({ checked: data.length, changed, failed: failed.length });
}

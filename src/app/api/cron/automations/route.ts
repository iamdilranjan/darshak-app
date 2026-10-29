import { runAutomation } from "@/lib/automations/run";
import { createAdminClient } from "@/lib/supabase/admin";

export const maxDuration = 300;

const BATCH = 20;

// Runs every automation that is due. Call it often (every 15 minutes is ideal) with
// "Authorization: Bearer $CRON_SECRET" — from Vercel Cron, or any cron service.
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = createAdminClient();
  const now = new Date();
  const { data, error } = await supabase
    .from("automations")
    .select("*")
    .eq("enabled", true)
    .lte("next_run_at", now.toISOString())
    .order("next_run_at")
    .limit(BATCH);
  if (error) return Response.json({ error: error.message }, { status: 500 });

  const counts = { sent: 0, skipped: 0, failed: 0 };
  for (const a of data) counts[(await runAutomation(supabase, a, { now })).status]++;
  return Response.json({ due: data.length, ...counts });
}

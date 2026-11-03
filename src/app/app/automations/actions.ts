"use server";

import { cleanCondition, cleanSchedule, nextRun } from "@/lib/automations/rules";
import { runAutomation } from "@/lib/automations/run";
import { RATE_LIMITED, withinLimit } from "@/lib/rate-limit";
import { createClient } from "@/lib/supabase/server";
import type { Json } from "@/lib/supabase/database.types";

type Result = { error?: string; message?: string };
const fail = (e: unknown, fallback: string): Result => ({ error: e && typeof e === "object" && "message" in e ? String(e.message) : fallback });

export type AutomationInput = {
  id?: string;
  orgId: string;
  datasetId: string;
  name: string;
  kind: "digest" | "alert";
  schedule: unknown;
  condition?: unknown;
  aiSummary: boolean;
  recipients: string[];
};

export async function saveAutomation(input: AutomationInput): Promise<Result> {
  const name = input.name.trim().slice(0, 100);
  if (!name) return { error: "Give it a name." };
  const recipients = [...new Set(input.recipients.map((r) => r.trim().toLowerCase()).filter(Boolean))];
  if (!recipients.length) return { error: "Pick at least one person to send it to." };
  let condition: Json | null = null;
  try {
    if (input.kind === "alert") condition = cleanCondition(input.condition) as unknown as Json;
  } catch (e) {
    return fail(e, "Check the alert rule.");
  }
  const schedule = cleanSchedule(input.schedule);
  const row = {
    org_id: input.orgId,
    dataset_id: input.datasetId,
    name,
    kind: input.kind,
    schedule: schedule as unknown as NonNullable<Json>,
    condition,
    options: { ai_summary: input.kind === "digest" && input.aiSummary } as NonNullable<Json>,
    recipients,
    next_run_at: nextRun(schedule, new Date()).toISOString(),
  };
  const supabase = await createClient();
  const { error } = input.id
    ? await supabase.from("automations").update(row).eq("id", input.id)
    : await supabase.from("automations").insert(row);
  if (error) return fail(error.code === "42501" ? { message: "Viewers can't create automations." } : error, "Couldn't save.");
  return {};
}

export async function setAutomationEnabled(id: string, enabled: boolean): Promise<Result> {
  const supabase = await createClient();
  const { data: a } = await supabase.from("automations").select("schedule").eq("id", id).maybeSingle();
  if (!a) return { error: "Automation not found." };
  const { error } = await supabase
    .from("automations")
    .update({ enabled, ...(enabled ? { next_run_at: nextRun(cleanSchedule(a.schedule), new Date()).toISOString() } : {}) })
    .eq("id", id);
  return error ? fail(error, "Couldn't update.") : {};
}

export async function deleteAutomation(id: string): Promise<Result> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("automations").delete().eq("id", id).select("id");
  if (error) return fail(error, "Couldn't delete.");
  if (!data?.length) return { error: "Only the person who made it, or an owner/admin, can delete it." };
  return {};
}

// Sends it right now as a test, without changing the schedule.
export async function testAutomation(id: string): Promise<Result> {
  const supabase = await createClient();
  const { data: a } = await supabase.from("automations").select("*").eq("id", id).maybeSingle();
  if (!a) return { error: "Automation not found." };
  const { data: canEdit } = await supabase.rpc("can_edit_org", { p_org_id: a.org_id });
  if (!canEdit) return { error: "Viewers can't send automations." };
  if (!(await withinLimit(supabase, "automationTest"))) return { error: RATE_LIMITED };
  const res = await runAutomation(supabase, a, { test: true });
  return res.status === "failed" ? { error: res.message } : { message: res.message };
}

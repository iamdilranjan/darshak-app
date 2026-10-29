import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import { streamChat } from "@/lib/ai/groq";
import { getAiConfig } from "@/lib/ai/key";
import { alertEmail, digestEmail, formatFor, type DigestKpi } from "@/lib/automations/email";
import {
  alertWindows,
  checkAlert,
  cleanCondition,
  cleanSchedule,
  describeCondition,
  describeSchedule,
  nextRun,
} from "@/lib/automations/rules";
import type { Analysis } from "@/lib/datasets/analyze";
import type { ColumnInfo } from "@/lib/datasets/parse";
import { loadServerTable } from "@/lib/datasets/server-table";
import { sendEmail } from "@/lib/email/send";
import { bucketLabel, defaultConfig, runQuery, type Metric, type WidgetConfig } from "@/lib/query/engine";
import type { Database } from "@/lib/supabase/database.types";

type Client = SupabaseClient<Database>;
export type AutomationRow = Database["public"]["Tables"]["automations"]["Row"];
export type RunResult = { status: "sent" | "skipped" | "failed"; message: string };

const appUrl = () => (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/$/, "");

// Runs one automation now: builds the summary or checks the alert, emails it,
// and records the run. `test` sends without moving the schedule.
export async function runAutomation(supabase: Client, a: AutomationRow, { test = false, now = new Date() } = {}): Promise<RunResult> {
  let result: RunResult;
  try {
    result = await execute(supabase, a, test);
  } catch (e) {
    result = { status: "failed", message: e instanceof Error ? e.message.slice(0, 300) : "Something went wrong." };
  }
  await supabase.from("automation_runs").insert({ automation_id: a.id, org_id: a.org_id, status: result.status, message: (test ? "Test: " : "") + result.message });
  await supabase
    .from("automations")
    .update({
      last_run_at: now.toISOString(),
      last_status: (test ? "Test: " : "") + result.message,
      ...(test ? {} : { next_run_at: nextRun(cleanSchedule(a.schedule), now).toISOString() }),
    })
    .eq("id", a.id);
  return result;
}

async function execute(supabase: Client, a: AutomationRow, test: boolean): Promise<RunResult> {
  const { data: ds } = await supabase
    .from("datasets")
    .select("id, name, file_path, file_name, columns, analysis, dataset_metrics(name, formula, format), organizations(name, ai_context)")
    .eq("id", a.dataset_id)
    .maybeSingle();
  if (!ds) return { status: "failed", message: "The report was deleted." };

  const columns = ds.columns as unknown as ColumnInfo[];
  const metrics: Metric[] = ds.dataset_metrics.map((m) => ({ name: m.name, formula: m.formula, format: m.format as Metric["format"] }));
  const analysis = ds.analysis as unknown as Analysis | null;
  const table = await loadServerTable(supabase, { filePath: ds.file_path, fileName: ds.file_name, columns });
  const workspace = ds.organizations?.name ?? "Your workspace";
  const url = `${appUrl()}/app/reports/${ds.id}`;

  if (a.kind === "alert") {
    const condition = cleanCondition(a.condition);
    const dateField = analysis?.dateColumn;
    if (!dateField) return { status: "failed", message: "This report has no date column, so alerts can't check a period." };
    const windows = alertWindows(condition.period, new Date());
    const valueIn = (w: { from: string; to: string }) => {
      const r = runQuery(table, metrics, {
        ...defaultConfig({ type: "kpi", title: "", measure: condition.measure, groupBy: null }),
        filters: [
          { field: dateField, op: "gte", value: w.from },
          { field: dateField, op: "lte", value: w.to },
        ],
      });
      return r.kind === "single" ? r.value : null;
    };
    const fmt = formatFor(/price|amount|revenue|sales|cost|profit|₹/i.test(condition.measure.field ?? "") ? "currency" : "number");
    const message = checkAlert(condition, valueIn(windows.current), valueIn(windows.previous), fmt);
    if (!message && !test) return { status: "skipped", message: "Checked — condition not met, nothing sent." };
    const email = alertEmail({
      automation: a.name,
      report: ds.name,
      workspace,
      url,
      message: message ?? `Test alert — right now the rule is not met.`,
      condition: describeCondition(condition),
    });
    await sendEmail({ to: a.recipients, ...email });
    return { status: "sent", message: message ? `Alert sent to ${a.recipients.length}.` : "Test alert sent." };
  }

  // Summary: the report's KPI cards (with their % change), top insights, and an optional AI note.
  const { data: widgets } = await supabase.from("widgets").select("config").eq("dataset_id", ds.id);
  const kpis: DigestKpi[] = (widgets ?? [])
    .map((w) => w.config as unknown as WidgetConfig)
    .filter((c) => c.type === "kpi")
    .slice(0, 6)
    .map((config) => {
      const r = runQuery(table, metrics, config);
      if (r.kind !== "single") return null;
      return {
        title: config.title,
        value: r.value === null ? "—" : formatFor(config.format)(r.value),
        change: r.trend?.change ?? null,
        vs: r.trend?.previous ? `${bucketLabel(r.trend.current)} vs ${bucketLabel(r.trend.previous)}` : null,
      };
    })
    .filter((k): k is DigestKpi => k !== null);
  if (!kpis.length) kpis.push({ title: "Rows", value: table.rows.length.toLocaleString("en-IN"), change: null, vs: null });
  const insights = (analysis?.insights ?? []).filter((i) => i.kind !== "summary").slice(0, 3).map((i) => ({ title: i.title, detail: i.detail }));

  let aiSummary: string | null = null;
  const options = (a.options ?? {}) as { ai_summary?: boolean };
  if (options.ai_summary) aiSummary = await summarize(supabase, a.org_id, ds.name, kpis, insights, ds.organizations?.ai_context ?? null);

  const email = digestEmail({
    automation: a.name,
    report: ds.name,
    workspace,
    url,
    kpis,
    insights,
    aiSummary,
    schedule: describeSchedule(cleanSchedule(a.schedule)),
  });
  await sendEmail({ to: a.recipients, ...email });
  return { status: "sent", message: `Summary sent to ${a.recipients.length}.` };
}

// A 2–3 sentence note on the numbers, from the workspace's AI. Skipped quietly if AI isn't set up.
async function summarize(
  supabase: Client,
  orgId: string,
  report: string,
  kpis: DigestKpi[],
  insights: { title: string; detail: string }[],
  aiContext: string | null,
): Promise<string | null> {
  const ai = await getAiConfig(supabase, orgId);
  if (!ai) return null;
  const facts = [...kpis.map((k) => `${k.title}: ${k.value}${k.change === null ? "" : ` (${(k.change * 100).toFixed(1)}% ${k.vs ?? ""})`}`), ...insights.map((i) => `${i.title} — ${i.detail}`)].join("\n");
  let text = "";
  try {
    for await (const e of streamChat({
      apiKey: ai.apiKey,
      model: ai.model,
      tools: [],
      messages: [
        {
          role: "system",
          content:
            "You write the opening note of a business report email. 2–3 short sentences, plain English, no headings or bullet points. " +
            "Use only the facts given; do not invent numbers. Mention the most important change first." +
            (aiContext ? `\nAbout the business: ${aiContext.slice(0, 600)}` : ""),
        },
        { role: "user", content: `Report: ${report}\n${facts}` },
      ],
    })) {
      if (e.type === "text") text += e.delta;
    }
  } catch {
    return null;
  }
  return text.trim().slice(0, 800) || null;
}

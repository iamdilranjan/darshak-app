import type { ChatEvent, Visual } from "@/lib/ai/events";
import { streamChat, type ChatMessage } from "@/lib/ai/groq";
import { getAiConfig } from "@/lib/ai/key";
import { buildSystemPrompt, buildWorkspacePrompt } from "@/lib/ai/prompt";
import { EXPLAIN_TOOL, QUERY_TOOL, toExplainArgs, toWidgetConfig, ToolArgumentError } from "@/lib/ai/tools";
import type { Analysis } from "@/lib/datasets/analyze";
import type { ColumnInfo } from "@/lib/datasets/parse";
import { loadServerTable } from "@/lib/datasets/server-table";
import { driverSteps, findDrivers } from "@/lib/query/drivers";
import { defaultConfig, fieldsOf, runQuery, type Filter, type Metric, type QueryResult, type Table, type WidgetConfig } from "@/lib/query/engine";
import { planOf } from "@/lib/plans";
import { RATE_LIMITED, withinLimit } from "@/lib/rate-limit";
import { createClient } from "@/lib/supabase/server";
import type { Json } from "@/lib/supabase/database.types";

export const maxDuration = 60;

const MAX_STEPS = 6;
// A workspace using its own Groq key pays for it, so only this safety cap applies.
const OWN_KEY_DAILY_LIMIT = 5000;
// Ask-across-reports looks at the most recent reports (keeps the prompt small).
const WORKSPACE_REPORTS = 8;

const DATASET_FIELDS =
  "id, org_id, name, file_path, file_name, row_count, columns, analysis, dataset_metrics(name, formula, format), organizations(ai_context, plan)";

type Source = {
  id: string;
  name: string;
  rowCount: number;
  filePath: string;
  fileName: string;
  columns: ColumnInfo[];
  metrics: Metric[];
  analysis: Analysis | null;
  fields: { name: string; type: string }[];
};

type ToolDef = { type: string; function: { name: string; description: string; parameters: { required: readonly string[]; properties: object } } };

// Adds the required "report" argument to a tool when the chat spans several reports.
function withReport(tool: ToolDef, names: string[]) {
  return {
    ...tool,
    function: {
      ...tool.function,
      parameters: {
        ...tool.function.parameters,
        required: ["report", ...tool.function.parameters.required],
        properties: { report: { type: "string", enum: names, description: "Exact name of the report to query." }, ...tool.function.parameters.properties },
      },
    },
  };
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return Response.json({ error: "Please log in again." }, { status: 401 });

  const body = (await request.json().catch(() => null)) as {
    chatId?: string;
    datasetId?: string;
    orgId?: string;
    message?: string;
    filters?: unknown;
  } | null;
  const message = body?.message?.trim().slice(0, 2000);
  if (!message || (!body?.datasetId && !body?.orgId)) return Response.json({ error: "Message and report are required." }, { status: 400 });

  // One report, or (from Home) the workspace's recent reports. RLS returns only what this person may see.
  const workspaceMode = !body.datasetId;
  const { data: rows } = workspaceMode
    ? await supabase.from("datasets").select(DATASET_FIELDS).eq("org_id", body.orgId!).order("created_at", { ascending: false }).limit(WORKSPACE_REPORTS)
    : await supabase.from("datasets").select(DATASET_FIELDS).eq("id", body.datasetId!);
  if (!rows?.length) return Response.json({ error: workspaceMode ? "Add a report first." : "Dataset not found." }, { status: 404 });

  const orgId = rows[0].org_id;
  const org = rows[0].organizations;
  const sources: Source[] = rows.map((d) => {
    const columns = d.columns as unknown as ColumnInfo[];
    const metrics: Metric[] = d.dataset_metrics.map((m) => ({ name: m.name, formula: m.formula, format: m.format as Metric["format"] }));
    const analysis = (d.analysis as unknown as Analysis | null) ?? null;
    return {
      id: d.id,
      name: d.name,
      rowCount: d.row_count,
      filePath: d.file_path,
      fileName: d.file_name,
      columns,
      metrics,
      analysis: analysis?.version ? analysis : null,
      fields: fieldsOf({ columns }, metrics),
    };
  });
  // Report names must be unique for the model to pick one; repeats get a number.
  const seen = new Map<string, number>();
  for (const s of sources) {
    const n = (seen.get(s.name) ?? 0) + 1;
    seen.set(s.name, n);
    if (n > 1) s.name = `${s.name} (${n})`;
  }

  const ai = await getAiConfig(supabase, orgId);
  if (!ai) {
    return Response.json({ error: "AI isn't set up yet. An admin can add a Groq API key in Settings → AI." }, { status: 503 });
  }

  if (!(await withinLimit(supabase, "chat"))) {
    return Response.json({ error: RATE_LIMITED }, { status: 429 });
  }

  // Counts this answer before the model runs (and can't be undone by deleting chats).
  const plan = planOf(org?.plan);
  const dailyLimit = ai.own ? OWN_KEY_DAILY_LIMIT : plan.limits.aiDaily;
  const { data: allowed } = await supabase.rpc("use_ai_answer", { p_org_id: orgId, p_limit: dailyLimit });
  if (!allowed) {
    return Response.json(
      {
        error: ai.own
          ? `This workspace has used ${dailyLimit} AI answers today. Try again tomorrow.`
          : `Your ${plan.name} plan includes ${dailyLimit} AI answers a day for the workspace. Upgrade, add your own Groq key in Settings, or try again tomorrow.`,
      },
      { status: 429 },
    );
  }

  // Find or create the chat. Workspace chats have no report.
  let chatId = body.chatId ?? null;
  if (chatId) {
    const { data: chat } = await supabase.from("chats").select("id").eq("id", chatId).maybeSingle();
    if (!chat) return Response.json({ error: "Chat not found." }, { status: 404 });
  } else {
    const { data: chat, error } = await supabase
      .from("chats")
      .insert({ org_id: orgId, dataset_id: workspaceMode ? null : sources[0].id, title: message.slice(0, 80) })
      .select("id")
      .single();
    if (error || !chat) return Response.json({ error: "Couldn't start a chat." }, { status: 500 });
    chatId = chat.id;
  }

  const { data: history } = await supabase
    .from("chat_messages")
    .select("role, content, visuals")
    .eq("chat_id", chatId)
    .order("created_at", { ascending: false })
    .limit(12);

  await supabase.from("chat_messages").insert({ chat_id: chatId, org_id: orgId, role: "user", content: message });

  // Report filters only apply when chatting inside one report.
  const reportFilters = workspaceMode ? [] : cleanFilters(body.filters, sources[0].fields.map((f) => f.name));
  const aiContext = org?.ai_context ?? null;
  const system = workspaceMode
    ? buildWorkspacePrompt({ reports: sources, aiContext })
    : buildSystemPrompt({
        datasetName: sources[0].name,
        rowCount: sources[0].rowCount,
        columns: sources[0].columns,
        metrics: sources[0].metrics,
        analysis: sources[0].analysis,
        aiContext,
      }) +
      (reportFilters.length
        ? `

The user is viewing the report filtered to: ${reportFilters.map((f) => `${f.field} ${f.op} ${f.value}`).join("; ")}. These filters are applied to every query automatically — mention that answers cover this filtered view.`
        : "");

  const messages: ChatMessage[] = [
    { role: "system", content: system },
    ...(history ?? []).reverse().map((m): ChatMessage => {
      const shown = (m.visuals as unknown as Visual[]).map((v) => v.config.title);
      return m.role === "user"
        ? { role: "user", content: m.content }
        : { role: "assistant", content: m.content + (shown.length ? `\n[Visuals shown: ${shown.join("; ")}]` : "") };
    }),
    { role: "user", content: message },
  ];
  const names = sources.map((s) => s.name);
  const tools = workspaceMode ? [withReport(QUERY_TOOL, names), withReport(EXPLAIN_TOOL, names)] : [QUERY_TOOL, EXPLAIN_TOOL];

  const tables = new Map<string, Table>();
  const tableOf = async (s: Source) => {
    const hit = tables.get(s.id);
    if (hit) return hit;
    const table = await loadServerTable(supabase, { filePath: s.filePath, fileName: s.fileName, columns: s.columns });
    tables.set(s.id, table);
    return table;
  };
  // Picks the report a tool call is about and strips the "report" argument.
  const pick = (raw: string): { source: Source; args: Record<string, unknown> } => {
    const args = JSON.parse(raw || "{}") as Record<string, unknown>;
    if (!workspaceMode) return { source: sources[0], args };
    const { report, ...rest } = args;
    const wanted = String(report ?? "");
    const source = sources.find((s) => s.name === wanted) ?? sources.find((s) => s.name.toLowerCase() === wanted.toLowerCase());
    if (!source) throw new ToolArgumentError(`Unknown report "${wanted}". Use one of: ${names.join(", ")}`);
    return { source, args: rest };
  };

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: ChatEvent) => controller.enqueue(encoder.encode(JSON.stringify(event) + "\n"));
      send({ type: "chat", chatId: chatId! });

      const visuals: Visual[] = [];
      let answer = "";

      async function runTool(rawArgs: string) {
        try {
          const { source, args } = pick(rawArgs);
          const config = toWidgetConfig(args, source.fields);
          config.filters = [...config.filters, ...reportFilters];
          send({ type: "status", text: `Calculating: ${config.title}` });
          const result = runQuery(await tableOf(source), source.metrics, config);
          // Charts from the workspace chat belong to no single report, so they can't be pinned.
          const visual: Visual = { datasetId: source.id, config, result, ...(workspaceMode ? { pinnable: false as const } : {}) };
          visuals.push(visual);
          send({ type: "visual", visual });
          return JSON.stringify({ ...(workspaceMode ? { report: source.name } : {}), ...summarize(config, result) });
        } catch (e) {
          const msg = e instanceof ToolArgumentError || e instanceof SyntaxError ? e.message : "Query failed.";
          return JSON.stringify({ error: msg });
        }
      }

      async function explainTool(rawArgs: string) {
        try {
          const { source, args: raw } = pick(rawArgs);
          const args = toExplainArgs(raw, source.fields);
          const dateField = source.analysis?.dateColumn;
          if (!dateField) return JSON.stringify({ error: `"${source.name}" has no date column, so changes over time can't be explained.` });
          send({ type: "status", text: "Finding what drove the change…" });
          const table = await tableOf(source);
          const report = findDrivers(table, source.metrics, { ...args, dateField, filters: reportFilters });
          const top = report.dims[0];
          if (top) {
            const name = args.measure.field ?? "Rows";
            const config = {
              ...defaultConfig({
                type: "waterfall",
                title: `${name}: ${report.previous.label} → ${report.current.label}, by ${top.field}`,
                measure: args.measure,
                groupBy: { field: top.field },
                format: (/price|amount|revenue|sales|cost|profit|₹/i.test(name) ? "currency" : "number") as WidgetConfig["format"],
              }),
              limit: 0,
            };
            const visual: Visual = {
              datasetId: source.id,
              config,
              result: { kind: "series", points: driverSteps(report, top), rows: table.rows.length },
              pinnable: false,
            };
            visuals.push(visual);
            send({ type: "visual", visual });
          }
          return JSON.stringify({
            ...(workspaceMode ? { report: source.name } : {}),
            measure: report.measure,
            previous: report.previous,
            current: report.current,
            change: report.change,
            change_pct: report.changePct,
            biggest_movers_by_column: report.dims.map((d) => ({
              column: d.field,
              top_3_share_of_movement: Math.round(d.explained * 100) / 100,
              groups: d.items.map((i) => ({ group: i.label, before: i.previous, now: i.current, change: i.delta })),
            })),
          });
        } catch (e) {
          return JSON.stringify({ error: e instanceof Error ? e.message : "Couldn't explain the change." });
        }
      }

      try {
        send({ type: "status", text: workspaceMode ? `Looking across ${sources.length} reports…` : "Reading your data…" });
        if (!workspaceMode) await tableOf(sources[0]);

        for (let step = 0; step < MAX_STEPS; step++) {
          let done: { content: string; toolCalls: { id: string; function: { name: string; arguments: string } }[] } | null = null;
          for await (const event of streamChat({ apiKey: ai.apiKey, model: ai.model, messages, tools, signal: request.signal })) {
            if (event.type === "text") {
              answer += event.delta;
              send({ type: "text", delta: event.delta });
            } else {
              done = event;
            }
          }
          if (!done || !done.toolCalls.length) break;

          messages.push({ role: "assistant", content: done.content || null, tool_calls: done.toolCalls.map((c) => ({ ...c, type: "function" as const })) });
          for (const call of done.toolCalls) {
            const content = call.function.name === "explain_change" ? await explainTool(call.function.arguments) : await runTool(call.function.arguments);
            messages.push({ role: "tool", tool_call_id: call.id, content });
          }
          if (answer && !answer.endsWith("\n")) {
            answer += "\n\n";
            send({ type: "text", delta: "\n\n" });
          }
        }

        if (!answer.trim() && !visuals.length) {
          answer = "I couldn't find an answer to that in your data. Try rephrasing, or ask about one of the columns.";
          send({ type: "text", delta: answer });
        }

        const { data: saved } = await supabase
          .from("chat_messages")
          .insert({
            chat_id: chatId!,
            org_id: orgId,
            role: "assistant",
            content: answer.trim(),
            visuals: visuals as unknown as NonNullable<Json>,
          })
          .select("id")
          .single();
        // Bumps updated_at (trigger) so the chat moves to the top of the list.
        await supabase.from("chats").update({ dataset_id: workspaceMode ? null : sources[0].id }).eq("id", chatId!);
        send({ type: "done", messageId: saved?.id ?? null });
      } catch (e) {
        if (!request.signal.aborted) {
          send({ type: "error", message: e instanceof Error ? e.message : "Something went wrong." });
        }
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store" },
  });
}

const FILTER_OPS: Filter["op"][] = ["eq", "neq", "gt", "gte", "lt", "lte", "contains"];

// Report filters from the browser: keep only well-formed ones on known fields.
function cleanFilters(raw: unknown, fieldNames: string[]): Filter[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .slice(0, 10)
    .filter(
      (f): f is Filter =>
        f && typeof f === "object" && fieldNames.includes(f.field) && FILTER_OPS.includes(f.op) && typeof f.value === "string",
    )
    .map((f) => ({ field: f.field, op: f.op, value: f.value.slice(0, 200) }));
}

// What the model sees from a query: compact numbers, never raw rows.
function summarize(config: WidgetConfig, result: QueryResult) {
  if (result.kind === "single") {
    return { title: config.title, rows_matched: result.rows, value: round(result.value), format: config.format };
  }
  const base = { title: config.title, rows_matched: result.rows, format: config.format };
  switch (result.kind) {
    case "series":
      return {
        ...base,
        groups: result.points.length,
        points: result.points.slice(0, 30).map((p) => [p.label, round(p.value)]),
        ...(result.forecast
          ? {
              forecast_method: "straight-line trend fitted to the points above; 80% range; ignores seasonality",
              forecast: result.forecast.map((p) => ({ period: p.label, value: round(p.value), low: round(p.low), high: round(p.high) })),
            }
          : {}),
      };
    case "matrix":
      return {
        ...base,
        rows: result.rowLabels.slice(0, 15),
        columns: result.colLabels,
        cells: result.cells.slice(0, 15).map((r) => r.map(round)),
      };
    case "points":
      return result.points[0]?.label !== undefined
        ? { ...base, bubbles: result.points.slice(0, 30).map((p) => ({ group: p.label, x: round(p.x), y: round(p.y), rows: p.size })) }
        : { ...base, dots: result.points.length, sample: result.points.slice(0, 20).map((p) => [round(p.x), round(p.y)]) };
    case "boxes":
      return {
        ...base,
        groups: result.boxes.slice(0, 20).map((b) => ({ group: b.label, min: round(b.min), q1: round(b.q1), median: round(b.median), q3: round(b.q3), max: round(b.max), outliers: b.outliers, n: b.n })),
      };
  }
}

function round(v: number | null) {
  return v === null ? null : Math.round(v * 100) / 100;
}

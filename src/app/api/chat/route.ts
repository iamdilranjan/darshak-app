import type { ChatEvent, Visual } from "@/lib/ai/events";
import { streamChat, type ChatMessage } from "@/lib/ai/groq";
import { getAiConfig } from "@/lib/ai/key";
import { buildSystemPrompt } from "@/lib/ai/prompt";
import { EXPLAIN_TOOL, QUERY_TOOL, toExplainArgs, toWidgetConfig, ToolArgumentError } from "@/lib/ai/tools";
import { driverSteps, findDrivers } from "@/lib/query/drivers";
import type { Analysis } from "@/lib/datasets/analyze";
import type { ColumnInfo } from "@/lib/datasets/parse";
import { loadServerTable } from "@/lib/datasets/server-table";
import { defaultConfig, fieldsOf, runQuery, type Filter, type Metric, type QueryResult, type WidgetConfig } from "@/lib/query/engine";
import { planOf } from "@/lib/plans";
import { createClient } from "@/lib/supabase/server";
import type { Json } from "@/lib/supabase/database.types";

export const maxDuration = 60;

const MAX_STEPS = 5;
// A workspace using its own Groq key pays for it, so only this safety cap applies.
const OWN_KEY_DAILY_LIMIT = 5000;

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return Response.json({ error: "Please log in again." }, { status: 401 });

  const body = (await request.json().catch(() => null)) as {
    chatId?: string;
    datasetId?: string;
    message?: string;
    filters?: unknown;
  } | null;
  const message = body?.message?.trim().slice(0, 2000);
  if (!message || !body?.datasetId) return Response.json({ error: "Message and dataset are required." }, { status: 400 });

  // RLS: returns the dataset only if the user is a member of its workspace.
  const { data: dataset } = await supabase
    .from("datasets")
    .select("id, org_id, name, file_path, file_name, row_count, columns, analysis, dataset_metrics(name, formula, format), organizations(ai_context, plan)")
    .eq("id", body.datasetId)
    .maybeSingle();
  if (!dataset) return Response.json({ error: "Dataset not found." }, { status: 404 });

  const ai = await getAiConfig(supabase, dataset.org_id);
  if (!ai) {
    return Response.json({ error: "AI isn't set up yet. An admin can add a Groq API key in Settings → AI." }, { status: 503 });
  }

  const plan = planOf(dataset.organizations?.plan);
  const dailyLimit = ai.own ? OWN_KEY_DAILY_LIMIT : plan.limits.aiDaily;
  const { data: usedToday } = await supabase.rpc("ai_answers_today", { p_org_id: dataset.org_id });
  if ((usedToday ?? 0) >= dailyLimit) {
    return Response.json(
      {
        error: ai.own
          ? `This workspace has used ${dailyLimit} AI answers today. Try again tomorrow.`
          : `Your ${plan.name} plan includes ${dailyLimit} AI answers a day for the workspace. Upgrade, add your own Groq key in Settings, or try again tomorrow.`,
      },
      { status: 429 },
    );
  }

  // Find or create the chat.
  let chatId = body.chatId ?? null;
  if (chatId) {
    const { data: chat } = await supabase.from("chats").select("id").eq("id", chatId).maybeSingle();
    if (!chat) return Response.json({ error: "Chat not found." }, { status: 404 });
  } else {
    const { data: chat, error } = await supabase
      .from("chats")
      .insert({ org_id: dataset.org_id, dataset_id: dataset.id, title: message.slice(0, 80) })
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

  await supabase.from("chat_messages").insert({ chat_id: chatId, org_id: dataset.org_id, role: "user", content: message });

  const columns = dataset.columns as unknown as ColumnInfo[];
  const metrics: Metric[] = dataset.dataset_metrics.map((m) => ({ name: m.name, formula: m.formula, format: m.format as Metric["format"] }));
  const analysis = (dataset.analysis as unknown as Analysis | null) ?? null;
  const fields = fieldsOf({ columns }, metrics);
  const reportFilters = cleanFilters(body.filters, fields.map((f) => f.name));

  const messages: ChatMessage[] = [
    {
      role: "system",
      content: buildSystemPrompt({
        datasetName: dataset.name,
        rowCount: dataset.row_count,
        columns,
        metrics,
        analysis: analysis?.version ? analysis : null,
        aiContext: dataset.organizations?.ai_context ?? null,
      }) +
        (reportFilters.length
          ? `

The user is viewing the report filtered to: ${reportFilters.map((f) => `${f.field} ${f.op} ${f.value}`).join("; ")}. These filters are applied to every query automatically — mention that answers cover this filtered view.`
          : ""),
    },
    ...(history ?? []).reverse().map((m): ChatMessage => {
      const shown = (m.visuals as unknown as Visual[]).map((v) => v.config.title);
      return m.role === "user"
        ? { role: "user", content: m.content }
        : { role: "assistant", content: m.content + (shown.length ? `\n[Visuals shown: ${shown.join("; ")}]` : "") };
    }),
    { role: "user", content: message },
  ];

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: ChatEvent) => controller.enqueue(encoder.encode(JSON.stringify(event) + "\n"));
      send({ type: "chat", chatId: chatId! });

      const visuals: Visual[] = [];
      let answer = "";
      try {
        send({ type: "status", text: "Reading your data…" });
        const table = await loadServerTable(supabase, { filePath: dataset.file_path, fileName: dataset.file_name, columns });

        for (let step = 0; step < MAX_STEPS; step++) {
          let done: { content: string; toolCalls: { id: string; function: { name: string; arguments: string } }[] } | null = null;
          for await (const event of streamChat({ apiKey: ai.apiKey, model: ai.model, messages, tools: [QUERY_TOOL, EXPLAIN_TOOL], signal: request.signal })) {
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
            const content = call.function.name === "explain_change" ? explainTool(call.function.arguments) : runTool(call.function.arguments);
            messages.push({ role: "tool", tool_call_id: call.id, content });
          }
          if (answer && !answer.endsWith("\n")) {
            answer += "\n\n";
            send({ type: "text", delta: "\n\n" });
          }
        }

        function runTool(rawArgs: string) {
          try {
            const config = toWidgetConfig(JSON.parse(rawArgs || "{}"), fields);
            config.filters = [...config.filters, ...reportFilters];
            send({ type: "status", text: `Calculating: ${config.title}` });
            const result = runQuery(table, metrics, config);
            const visual = { datasetId: dataset!.id, config, result };
            visuals.push(visual);
            send({ type: "visual", visual });
            return JSON.stringify(summarize(config, result));
          } catch (e) {
            const msg = e instanceof ToolArgumentError || e instanceof SyntaxError ? e.message : "Query failed.";
            return JSON.stringify({ error: msg });
          }
        }

        function explainTool(rawArgs: string) {
          try {
            const args = toExplainArgs(JSON.parse(rawArgs || "{}"), fields);
            const dateField = analysis?.dateColumn;
            if (!dateField) return JSON.stringify({ error: "This dataset has no date column, so changes over time can't be explained." });
            send({ type: "status", text: "Finding what drove the change…" });
            const report = findDrivers(table, metrics, { ...args, dateField, filters: reportFilters });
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
                datasetId: dataset!.id,
                config,
                result: { kind: "series", points: driverSteps(report, top), rows: table.rows.length },
                pinnable: false,
              };
              visuals.push(visual);
              send({ type: "visual", visual });
            }
            return JSON.stringify({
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

        if (!answer.trim() && !visuals.length) {
          answer = "I couldn't find an answer to that in this dataset. Try rephrasing, or ask about one of its columns.";
          send({ type: "text", delta: answer });
        }

        const { data: saved } = await supabase
          .from("chat_messages")
          .insert({
            chat_id: chatId!,
            org_id: dataset.org_id,
            role: "assistant",
            content: answer.trim(),
            visuals: visuals as unknown as NonNullable<Json>,
          })
          .select("id")
          .single();
        await supabase.from("chats").update({ dataset_id: dataset.id }).eq("id", chatId!);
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

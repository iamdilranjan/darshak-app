// The single tool the model can call: run a query on the dataset through our
// query engine. Arguments are validated strictly; errors go back to the model
// so it can correct itself.

import { defaultConfig, type Aggregation, type DateGrain, type FilterOp, type WidgetConfig, type WidgetType } from "@/lib/query/engine";

const TYPES: WidgetType[] = [
  "kpi", "bar", "column", "line", "area", "table", "donut", "treemap", "funnel", "pareto", "lollipop", "waterfall", "histogram",
  "stacked", "grouped", "heatmap", "scatter", "bubble", "box", "map",
];
const AGGS: Aggregation[] = ["sum", "avg", "count", "distinct", "min", "max"];
const GRAINS: DateGrain[] = ["day", "week", "month", "quarter", "year"];
const OPS: FilterOp[] = ["eq", "neq", "gt", "gte", "lt", "lte", "contains"];

export const QUERY_TOOL = {
  type: "function",
  function: {
    name: "query_data",
    description:
      "Run an aggregate query on the user's dataset and show the result to the user as a visual. " +
      "Use this for EVERY number you mention. Call it multiple times for multi-part questions.",
    parameters: {
      type: "object",
      additionalProperties: false,
      required: ["visual", "title", "measure_field", "aggregation"],
      properties: {
        visual: {
          type: "string",
          enum: TYPES,
          description:
            "kpi = single number (no group_by). bar = ranking categories. column = few categories or periods. line/area = trend over a date. " +
            "donut = share of a whole with up to 6 categories. treemap = share of a whole with many categories. funnel = ordered stages. " +
            "pareto = which few categories make 80% of the total. lollipop = ranking many categories. waterfall = how categories add up to a total, or change period to period over a date. " +
            "histogram = spread of a NUMBER column across ranges (group_by must be that number column, aggregation usually count). table = detail. " +
            "stacked/grouped = each group_by value split by split_by (e.g. revenue by region split by category). heatmap = group_by rows × split_by columns, e.g. category × month. " +
            "scatter = one dot per row: measure_field is X, y_field is Y (both numbers), no group_by. bubble = per group_by: X = measure_field+aggregation, Y = y_field+y_aggregation, size = rows. " +
            "box = spread of the number measure_field within each group_by value (median, middle half, range). " +
            "map = India map, only when group_by is a column of Indian state / UT names.",
        },
        title: { type: "string", description: "Short chart title, e.g. 'Revenue by region'." },
        measure_field: {
          type: ["string", "null"],
          description: "Exact column or custom metric name to aggregate, or null to count rows.",
        },
        aggregation: { type: "string", enum: AGGS },
        group_by: {
          type: ["string", "null"],
          description: "Exact column to group by (category or date; a number column only for histogram). Null for a single number.",
        },
        date_grain: { type: ["string", "null"], enum: [...GRAINS, null], description: "Only when group_by is a date column." },
        split_by: { type: ["string", "null"], description: "Second column for stacked, grouped and heatmap (category or date)." },
        y_field: { type: ["string", "null"], description: "Y number column for scatter, or the Y measure for bubble." },
        y_aggregation: { type: ["string", "null"], enum: [...AGGS, null], description: "How to aggregate y_field for bubble." },
        forecast_periods: {
          type: ["integer", "null"],
          minimum: 0,
          maximum: 12,
          description:
            "line/area over a date only: project this many periods ahead with a straight-line trend and an 80% range. Use when the user asks about the future.",
        },
        filters: {
          type: "array",
          items: {
            type: "object",
            additionalProperties: false,
            required: ["field", "op", "value"],
            properties: {
              field: { type: "string" },
              op: { type: "string", enum: OPS },
              value: { type: "string" },
            },
          },
        },
        sort: { type: "string", enum: ["value-desc", "value-asc", "label"] },
        limit: { type: "integer", minimum: 1, maximum: 50, description: "Max groups to return for categories (default 10)." },
        format: { type: "string", enum: ["number", "currency", "percent"], description: "currency for money (₹)." },
      },
    },
  },
} as const;

export type FieldInfo = { name: string; type: string };

export class ToolArgumentError extends Error {}

const str = (v: unknown) => (typeof v === "string" ? v.trim() : null);

// Turns raw tool arguments into a safe WidgetConfig, or throws ToolArgumentError
// with a message the model can act on.
export function toWidgetConfig(raw: unknown, fields: FieldInfo[]): WidgetConfig {
  if (!raw || typeof raw !== "object") throw new ToolArgumentError("Arguments must be a JSON object.");
  const a = raw as Record<string, unknown>;
  const names = fields.map((f) => f.name);
  const field = (name: string | null, what: string) => {
    if (name === null) return null;
    const exact = fields.find((f) => f.name === name) ?? fields.find((f) => f.name.toLowerCase() === name.toLowerCase());
    if (!exact) throw new ToolArgumentError(`Unknown ${what} "${name}". Use one of: ${names.join(", ")}.`);
    return exact;
  };

  const type = str(a.visual) as WidgetType;
  if (!TYPES.includes(type)) throw new ToolArgumentError(`visual must be one of ${TYPES.join(", ")}.`);

  const agg = str(a.aggregation) as Aggregation;
  if (!AGGS.includes(agg)) throw new ToolArgumentError(`aggregation must be one of ${AGGS.join(", ")}.`);

  const measure = field(str(a.measure_field) || null, "measure_field");
  const numeric = measure && (measure.type === "integer" || measure.type === "number");
  if (measure && !numeric && agg !== "count" && agg !== "distinct") {
    throw new ToolArgumentError(`"${measure.name}" is not numeric, so only count or distinct work on it.`);
  }
  if (!measure && agg !== "count") throw new ToolArgumentError("measure_field null means counting rows; use aggregation 'count'.");

  const group = type === "kpi" || type === "scatter" ? null : field(str(a.group_by) || null, "group_by");
  if (type !== "kpi" && type !== "scatter" && !group) {
    throw new ToolArgumentError(`A ${type} visual needs group_by. Use visual 'kpi' for a single number.`);
  }
  const isNum = (f: FieldInfo | null) => Boolean(f && (f.type === "integer" || f.type === "number"));
  if ((type === "scatter" || type === "box") && !isNum(measure)) {
    throw new ToolArgumentError(`A ${type} needs measure_field set to a number column.`);
  }
  const yField = type === "scatter" || type === "bubble" ? field(str(a.y_field) || null, "y_field") : null;
  if (type === "scatter" && !isNum(yField)) throw new ToolArgumentError("A scatter needs y_field set to a number column.");
  if (yField && !isNum(yField)) throw new ToolArgumentError(`y_field "${yField.name}" must be a number column.`);
  const yAggRaw = str(a.y_aggregation) as Aggregation | null;
  const yAgg: Aggregation = yField ? (yAggRaw && AGGS.includes(yAggRaw) ? yAggRaw : "avg") : "count";

  const splitTypes: WidgetType[] = ["stacked", "grouped", "heatmap"];
  const split = splitTypes.includes(type) ? field(str(a.split_by) || null, "split_by") : null;
  if (splitTypes.includes(type)) {
    if (!split) throw new ToolArgumentError(`A ${type} needs split_by (a second category or date column).`);
    if (isNum(split)) throw new ToolArgumentError(`split_by "${split.name}" is numeric; use a category or date column.`);
    if (split.name === group?.name) throw new ToolArgumentError("split_by must be different from group_by.");
  }
  const groupIsNumeric = group && (group.type === "integer" || group.type === "number");
  if (type === "histogram" && !groupIsNumeric) {
    throw new ToolArgumentError("A histogram needs group_by set to a number column, to split it into ranges.");
  }
  if (type !== "histogram" && groupIsNumeric) {
    throw new ToolArgumentError(`group_by "${group!.name}" is numeric; group by a category or date column, or use visual 'histogram'.`);
  }
  const grainRaw = str(a.date_grain) as DateGrain | null;
  const grain = group?.type === "date" ? (grainRaw && GRAINS.includes(grainRaw) ? grainRaw : "month") : undefined;

  const filters = Array.isArray(a.filters)
    ? a.filters.slice(0, 10).map((f) => {
        const o = (f ?? {}) as Record<string, unknown>;
        const op = str(o.op) as FilterOp;
        if (!OPS.includes(op)) throw new ToolArgumentError(`Filter op must be one of ${OPS.join(", ")}.`);
        return { field: field(str(o.field), "filter field")!.name, op, value: String(o.value ?? "").slice(0, 200) };
      })
    : [];

  const sortRaw = str(a.sort);
  const sort = sortRaw === "value-asc" || sortRaw === "label" ? sortRaw : "value-desc";
  const limit = Number.isInteger(a.limit) ? Math.min(50, Math.max(1, a.limit as number)) : 10;
  const formatRaw = str(a.format);
  const format = formatRaw === "currency" || formatRaw === "percent" ? formatRaw : "number";
  const title = (str(a.title) || "Result").slice(0, 80);

  return defaultConfig({
    type,
    title,
    measure: { field: measure?.name ?? null, agg },
    groupBy: group ? (type === "histogram" ? { field: group.name, bins: 10 } : { field: group.name, grain }) : null,
    series: split ? { field: split.name, grain: split.type === "date" ? "month" : undefined } : null,
    y: type === "scatter" || type === "bubble" ? { field: yField?.name ?? null, agg: yAgg } : null,
    forecast:
      (type === "line" || type === "area") && group?.type === "date" && Number.isInteger(a.forecast_periods)
        ? Math.min(12, Math.max(0, a.forecast_periods as number)) || undefined
        : undefined,
    filters,
    sort,
    limit,
    format,
  });
}

// Second tool: explain why a number changed between two months.
export const EXPLAIN_TOOL = {
  type: "function",
  function: {
    name: "explain_change",
    description:
      "Explain WHY a total changed between two months: finds which categories (region, product, channel…) moved it most. " +
      "Use for questions like 'why did revenue drop?', 'what drove the growth?', 'kyun gira?'. Shows the user a waterfall.",
    parameters: {
      type: "object",
      additionalProperties: false,
      required: ["measure_field", "aggregation"],
      properties: {
        measure_field: { type: ["string", "null"], description: "Number column or metric to explain, or null to explain the row count." },
        aggregation: { type: "string", enum: ["sum", "count"], description: "sum for amounts, count for number of rows/orders." },
        current_month: { type: "string", description: "YYYY-MM. Omit for the latest month in the data." },
        previous_month: { type: "string", description: "YYYY-MM to compare with. Omit for the month before current_month." },
      },
    },
  },
} as const;

export type ExplainArgs = { measure: { field: string | null; agg: "sum" | "count" }; current?: string; previous?: string };

export function toExplainArgs(raw: unknown, fields: FieldInfo[]): ExplainArgs {
  if (!raw || typeof raw !== "object") throw new ToolArgumentError("Arguments must be a JSON object.");
  const a = raw as Record<string, unknown>;
  const agg = a.aggregation === "count" ? "count" : a.aggregation === "sum" ? "sum" : null;
  if (!agg) throw new ToolArgumentError("aggregation must be sum or count.");
  let field: string | null = null;
  if (a.measure_field !== null && a.measure_field !== undefined) {
    const name = String(a.measure_field);
    const f = fields.find((x) => x.name === name) ?? fields.find((x) => x.name.toLowerCase() === name.toLowerCase());
    if (!f) throw new ToolArgumentError(`Unknown column "${name}". Use one of: ${fields.map((x) => x.name).join(", ")}`);
    field = f.name;
  }
  if (agg === "sum" && !field) throw new ToolArgumentError("sum needs a measure_field.");
  const month = (v: unknown, what: string) => {
    if (v === undefined || v === null || v === "") return undefined;
    const s = String(v).trim();
    if (!/^\d{4}-\d{2}$/.test(s)) throw new ToolArgumentError(`${what} must look like 2026-03.`);
    return s;
  };
  return { measure: { field, agg }, current: month(a.current_month, "current_month"), previous: month(a.previous_month, "previous_month") };
}

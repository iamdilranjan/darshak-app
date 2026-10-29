// The single tool the model can call: run a query on the dataset through our
// query engine. Arguments are validated strictly; errors go back to the model
// so it can correct itself.

import { defaultConfig, type Aggregation, type DateGrain, type FilterOp, type WidgetConfig, type WidgetType } from "@/lib/query/engine";

const TYPES: WidgetType[] = ["kpi", "bar", "column", "line", "area", "table", "donut", "treemap", "funnel", "pareto", "lollipop", "waterfall", "histogram"];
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
            "histogram = spread of a NUMBER column across ranges (group_by must be that number column, aggregation usually count). table = detail.",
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

  const group = type === "kpi" ? null : field(str(a.group_by) || null, "group_by");
  if (type !== "kpi" && !group) throw new ToolArgumentError(`A ${type} visual needs group_by. Use visual 'kpi' for a single number.`);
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
    filters,
    sort,
    limit,
    format,
  });
}

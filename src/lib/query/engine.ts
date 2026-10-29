// Runs a widget's query (filter → group → aggregate → sort → limit) over a parsed
// dataset in the browser. Custom metrics are calculated columns added per row.

import { toDate, toNumber } from "@/lib/datasets/analyze";
import type { Cell, ColumnInfo } from "@/lib/datasets/parse";
import { compileFormula } from "@/lib/query/formula";

export type Aggregation = "sum" | "avg" | "count" | "distinct" | "min" | "max";
export type DateGrain = "day" | "week" | "month" | "quarter" | "year";
export type FilterOp = "eq" | "neq" | "gt" | "gte" | "lt" | "lte" | "contains";
export type Filter = { field: string; op: FilterOp; value: string };
export type ValueFormat = "number" | "currency" | "percent";

export type WidgetType =
  | "kpi"
  | "bar"
  | "column"
  | "line"
  | "area"
  | "table"
  | "donut"
  | "treemap"
  | "funnel"
  | "pareto"
  | "lollipop"
  | "waterfall"
  | "histogram";

// Chart types that group by a number column's ranges instead of categories or dates.
export const BINNED_TYPES: WidgetType[] = ["histogram"];

export type WidgetConfig = {
  type: WidgetType;
  title: string;
  measure: { field: string | null; agg: Aggregation };
  groupBy: { field: string; grain?: DateGrain; bins?: number } | null;
  filters: Filter[];
  sort: "value-desc" | "value-asc" | "label";
  limit: number;
  color: number; // 1-5, a slot in the validated chart palette
  format: ValueFormat;
  // KPIs only: show change vs the previous month and a monthly sparkline, using this date column.
  compare?: { dateField: string };
};

export type Metric = { name: string; formula: string; format: ValueFormat };

export type KpiTrend = { spark: number[]; change: number | null; current: string; previous: string | null };

export type QueryResult =
  | { kind: "single"; value: number | null; rows: number; trend?: KpiTrend }
  | { kind: "series"; points: { label: string; value: number }[]; rows: number };

export type Table = { columns: ColumnInfo[]; rows: Cell[][] };

// Fields a widget can use: real columns plus custom metrics (always numeric).
export function fieldsOf(table: Pick<Table, "columns">, metrics: Metric[]) {
  return [
    ...table.columns.map((c) => ({ name: c.name, type: c.type, metric: false })),
    ...metrics.map((m) => ({ name: m.name, type: "number" as const, metric: true })),
  ];
}

export function runQuery(table: Table, metrics: Metric[], config: WidgetConfig): QueryResult {
  const index = new Map(table.columns.map((c, i) => [c.name, i]));
  const types = new Map(table.columns.map((c) => [c.name, c.type]));
  const compiled = new Map(
    metrics.map((m) => [m.name, compileFormula(m.formula, table.columns.map((c) => c.name))]),
  );

  const raw = (row: Cell[], field: string): Cell => {
    const i = index.get(field);
    return i === undefined ? null : (row[i] ?? null);
  };
  const num = (row: Cell[], field: string): number | null => {
    const formula = compiled.get(field);
    if (formula) return formula.evaluate((col) => toNumber(raw(row, col)));
    return toNumber(raw(row, field));
  };

  const rows = table.rows.filter((row) => config.filters.every((f) => matches(f, row)));

  function matches(f: Filter, row: Cell[]) {
    const isNumeric = compiled.has(f.field) || types.get(f.field) === "integer" || types.get(f.field) === "number";
    if (f.op === "contains") return String(raw(row, f.field) ?? "").toLowerCase().includes(f.value.toLowerCase());
    if (types.get(f.field) === "date") {
      // Dates compare as YYYY-MM-DD strings, so "2026-03" style prefixes work too.
      const d = toDate(raw(row, f.field));
      if (!d) return false;
      const v = d.toISOString().slice(0, 10);
      const target = f.value.trim();
      const head = v.slice(0, target.length);
      switch (f.op) {
        case "eq": return head === target;
        case "neq": return head !== target;
        case "gt": return head > target;
        case "gte": return head >= target;
        case "lt": return head < target;
        case "lte": return head <= target;
      }
    }
    if (isNumeric && f.op !== "eq" && f.op !== "neq") {
      const v = num(row, f.field);
      const target = Number(f.value);
      if (v === null || !Number.isFinite(target)) return false;
      return f.op === "gt" ? v > target : f.op === "gte" ? v >= target : f.op === "lt" ? v < target : v <= target;
    }
    const v = isNumeric ? num(row, f.field) : raw(row, f.field);
    const equal = v !== null && String(v).toLowerCase() === f.value.trim().toLowerCase();
    return f.op === "neq" ? !equal : f.op === "eq" ? equal : false;
  }

  const aggregate = (group: Cell[][]) => aggregateRows(group, config.measure, (row, field) =>
    config.measure.agg === "count" || config.measure.agg === "distinct" ? raw(row, field) ?? num(row, field) : num(row, field),
  );

  if (!config.groupBy || config.type === "kpi") {
    const single: QueryResult = { kind: "single", value: aggregate(rows), rows: rows.length };
    if (config.type === "kpi" && config.compare && types.get(config.compare.dateField) === "date") {
      single.trend = monthlyTrend(rows, (row) => toDate(raw(row, config.compare!.dateField)), aggregate);
    }
    return single;
  }

  const { field, grain } = config.groupBy;
  const isDate = types.get(field) === "date";
  const isNumericField = compiled.has(field) || types.get(field) === "integer" || types.get(field) === "number";

  if (config.type === "histogram" && isNumericField) {
    return { kind: "series", points: binned(rows, (row) => num(row, field), aggregate, config.groupBy.bins ?? 10), rows: rows.length };
  }

  const groups = new Map<string, Cell[][]>();
  for (const row of rows) {
    let key: string;
    if (isDate) {
      const d = toDate(raw(row, field));
      if (!d) continue;
      key = bucket(d, grain ?? "month");
    } else {
      const v = raw(row, field);
      key = v === null ? "(blank)" : String(v);
    }
    const list = groups.get(key);
    if (list) list.push(row);
    else groups.set(key, [row]);
  }

  let points = [...groups.entries()]
    .map(([label, group]) => ({ label, value: aggregate(group) }))
    .filter((p): p is { label: string; value: number } => p.value !== null);

  if (isDate || config.sort === "label") {
    points.sort((a, b) => a.label.localeCompare(b.label, undefined, { numeric: true }));
  } else {
    points.sort((a, b) => (config.sort === "value-asc" ? a.value - b.value : b.value - a.value));
  }
  if (!isDate && config.limit > 0) points = points.slice(0, config.limit);

  return { kind: "series", points, rows: rows.length };
}

// Equal-width ranges over a number column, in order (empty ranges kept so the shape is honest).
function binned(rows: Cell[][], valueOf: (row: Cell[]) => number | null, aggregate: (rows: Cell[][]) => number | null, bins: number) {
  const values = rows.map((row) => [row, valueOf(row)] as const).filter((x): x is readonly [Cell[], number] => x[1] !== null);
  if (!values.length) return [];
  let min = Infinity;
  let max = -Infinity;
  for (const [, v] of values) {
    if (v < min) min = v;
    if (v > max) max = v;
  }
  if (min === max) return [{ label: fmtRange(min, max), value: aggregate(values.map(([row]) => row)) ?? 0 }];
  const count = Math.max(2, Math.min(50, Math.round(bins)));
  const width = (max - min) / count;
  const groups: Cell[][][] = Array.from({ length: count }, () => []);
  for (const [row, v] of values) groups[Math.min(count - 1, Math.floor((v - min) / width))].push(row);
  return groups.map((group, i) => ({ label: fmtRange(min + i * width, min + (i + 1) * width), value: group.length ? (aggregate(group) ?? 0) : 0 }));
}

function fmtRange(a: number, b: number) {
  const f = (v: number) => (Math.abs(v) >= 1e5 ? `${(v / 1e5).toFixed(1)}L` : v.toLocaleString("en-IN", { maximumFractionDigits: Math.abs(v) < 10 ? 1 : 0 }));
  return `${f(a)}–${f(b)}`;
}

export type WaterfallStep = { label: string; start: number; end: number; delta: number; kind: "up" | "down" | "total" };

// Waterfall bars: over time, each period's change from the previous one; for
// categories, each one's contribution building up to a final Total.
export function waterfallSteps(points: { label: string; value: number }[], overTime: boolean): WaterfallStep[] {
  if (!points.length) return [];
  if (overTime) {
    const [first, ...rest] = points;
    const steps: WaterfallStep[] = [{ label: first.label, start: 0, end: first.value, delta: first.value, kind: "total" }];
    let prev = first.value;
    for (const p of rest) {
      steps.push({ label: p.label, start: prev, end: p.value, delta: p.value - prev, kind: p.value >= prev ? "up" : "down" });
      prev = p.value;
    }
    return steps;
  }
  const steps: WaterfallStep[] = [];
  let running = 0;
  for (const p of points) {
    steps.push({ label: p.label, start: running, end: running + p.value, delta: p.value, kind: p.value >= 0 ? "up" : "down" });
    running += p.value;
  }
  steps.push({ label: "Total", start: 0, end: running, delta: running, kind: "total" });
  return steps;
}

// Pareto: biggest first, with the running share of the total.
export function paretoPoints(points: { label: string; value: number }[]) {
  const sorted = [...points].sort((a, b) => b.value - a.value);
  const total = sorted.reduce((s, p) => s + p.value, 0) || 1;
  let running = 0;
  return sorted.map((p) => {
    running += p.value;
    return { ...p, cumulative: running / total };
  });
}

function monthlyTrend(rows: Cell[][], dateOf: (row: Cell[]) => Date | null, aggregate: (rows: Cell[][]) => number | null): KpiTrend | undefined {
  const months = new Map<string, Cell[][]>();
  for (const row of rows) {
    const d = dateOf(row);
    if (!d) continue;
    const key = d.toISOString().slice(0, 7);
    const list = months.get(key);
    if (list) list.push(row);
    else months.set(key, [row]);
  }
  const keys = [...months.keys()].sort();
  if (!keys.length) return undefined;
  const values = keys.map((k) => aggregate(months.get(k)!) ?? 0);
  const last = values[values.length - 1];
  const prev = values.length > 1 ? values[values.length - 2] : null;
  return {
    spark: values.slice(-12),
    change: prev ? (last - prev) / Math.abs(prev) : null,
    current: keys[keys.length - 1],
    previous: keys.length > 1 ? keys[keys.length - 2] : null,
  };
}

function aggregateRows(
  rows: Cell[][],
  measure: WidgetConfig["measure"],
  value: (row: Cell[], field: string) => Cell | number | null,
): number | null {
  if (measure.agg === "count" && !measure.field) return rows.length;
  if (!measure.field) return null;
  const field = measure.field;

  if (measure.agg === "count") return rows.filter((r) => value(r, field) !== null).length;
  if (measure.agg === "distinct") return new Set(rows.map((r) => value(r, field)).filter((v) => v !== null).map(String)).size;

  const nums = rows.map((r) => value(r, field)).filter((v): v is number => typeof v === "number");
  if (!nums.length) return null;
  switch (measure.agg) {
    case "sum":
      return nums.reduce((s, v) => s + v, 0);
    case "avg":
      return nums.reduce((s, v) => s + v, 0) / nums.length;
    case "min":
      return Math.min(...nums);
    case "max":
      return Math.max(...nums);
  }
}

// Sortable bucket keys: 2026-03-24, 2026-W12, 2026-03, 2026-Q1, 2026
function bucket(d: Date, grain: DateGrain) {
  const y = d.getUTCFullYear();
  const m = d.getUTCMonth() + 1;
  switch (grain) {
    case "day":
      return d.toISOString().slice(0, 10);
    case "week": {
      // ISO week number
      const t = new Date(Date.UTC(y, d.getUTCMonth(), d.getUTCDate()));
      const day = t.getUTCDay() || 7;
      t.setUTCDate(t.getUTCDate() + 4 - day);
      const week = Math.ceil(((t.getTime() - Date.UTC(t.getUTCFullYear(), 0, 1)) / 86_400_000 + 1) / 7);
      return `${t.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
    }
    case "month":
      return `${y}-${String(m).padStart(2, "0")}`;
    case "quarter":
      return `${y}-Q${Math.ceil(m / 3)}`;
    case "year":
      return String(y);
  }
}

export function bucketLabel(key: string) {
  if (/^\d{4}-\d{2}-\d{2}$/.test(key)) {
    return new Date(`${key}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });
  }
  if (/^\d{4}-\d{2}$/.test(key)) {
    return new Date(`${key}-01T00:00:00Z`).toLocaleDateString("en-IN", { month: "short", year: "numeric", timeZone: "UTC" });
  }
  if (/^\d{4}-Q\d$/.test(key)) return `${key.slice(5)} ${key.slice(0, 4)}`;
  if (/^\d{4}-W\d{2}$/.test(key)) return `Wk ${Number(key.slice(6))}, ${key.slice(0, 4)}`;
  return key;
}

export const AGG_LABELS: Record<Aggregation, string> = {
  sum: "Sum",
  avg: "Average",
  count: "Count",
  distinct: "Unique count",
  min: "Minimum",
  max: "Maximum",
};

export function defaultConfig(partial?: Partial<WidgetConfig>): WidgetConfig {
  return {
    type: "bar",
    title: "",
    measure: { field: null, agg: "count" },
    groupBy: null,
    filters: [],
    sort: "value-desc",
    limit: 10,
    color: 1,
    format: "number",
    ...partial,
  };
}

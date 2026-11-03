// Runs a widget's query (filter → group → aggregate → sort → limit) over a parsed
// dataset in the browser. Custom metrics are calculated columns added per row.

import { toDate, toNumber } from "@/lib/datasets/analyze";
import type { Cell, ColumnInfo } from "@/lib/datasets/parse";
import { forecastSeries, type ForecastPoint } from "@/lib/query/forecast";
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
  | "histogram"
  | "stacked"
  | "grouped"
  | "heatmap"
  | "scatter"
  | "bubble"
  | "box"
  | "map";

// Charts that break each group down by a second column ("Split by").
export const SPLIT_TYPES: WidgetType[] = ["stacked", "grouped", "heatmap"];

// Chart types that group by a number column's ranges instead of categories or dates.
export const BINNED_TYPES: WidgetType[] = ["histogram"];

export type WidgetConfig = {
  type: WidgetType;
  title: string;
  measure: { field: string | null; agg: Aggregation };
  groupBy: { field: string; grain?: DateGrain; bins?: number } | null;
  filters: Filter[];
  sort: "value-desc" | "value-asc" | "label";
  // line / area over a date: how many periods to project ahead (0 or missing = off).
  forecast?: number;
  limit: number;
  color: number; // 1-5, a slot in the validated chart palette
  format: ValueFormat;
  // stacked / grouped / heatmap: the second column each group is split by.
  series?: { field: string; grain?: DateGrain } | null;
  // scatter: the Y number column (measure.field is X). bubble: the Y measure per group.
  y?: { field: string | null; agg: Aggregation } | null;
  // KPIs only: show a change and a monthly sparkline, using this date column.
  // mode (set report-wide): latest month vs the month before (default) or vs the same month last year;
  // or, with a date range, the range vs the period just before it or the same dates last year.
  compare?: { dateField: string; mode?: CompareMode; range?: { from: string; to: string } };
};

export type CompareMode = "prev-month" | "last-year-month" | "prev-period" | "last-year-period";

export type Metric = { name: string; formula: string; format: ValueFormat };

export type KpiTrend = {
  spark: number[];
  change: number | null;
  current: string;
  previous: string | null;
  // Set for date-range comparisons, where current/previous aren't single months.
  labels?: { current: string; previous: string };
  // The month we wanted to compare with but the data doesn't reach (e.g. a year back).
  missing?: string;
};

export type BoxStats = { label: string; min: number; q1: number; median: number; q3: number; max: number; outliers: number; n: number };

export type QueryResult =
  | { kind: "single"; value: number | null; rows: number; trend?: KpiTrend }
  | { kind: "matrix"; rowLabels: string[]; colLabels: string[]; cells: (number | null)[][]; rows: number }
  | { kind: "points"; points: { x: number; y: number; size?: number; label?: string }[]; rows: number; sampled: boolean }
  | { kind: "boxes"; boxes: BoxStats[]; rows: number }
  | { kind: "series"; points: { label: string; value: number }[]; rows: number; forecast?: ForecastPoint[] };

export type Table = { columns: ColumnInfo[]; rows: Cell[][] };

// Fields a widget can use: real columns plus custom metrics (always numeric).
export function fieldsOf(table: Pick<Table, "columns">, metrics: Metric[]) {
  return [
    ...table.columns.map((c) => ({ name: c.name, type: c.type, metric: false })),
    ...metrics.map((m) => ({ name: m.name, type: "number" as const, metric: true })),
  ];
}

// Column lookups, formula metrics and filter matching shared by queries and exports.
function prepare(table: Table, metrics: Metric[]) {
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

  return { types, compiled, raw, num, matches };
}

// The rows that pass the filters, with every column (for "download data").
export function filterTable(table: Table, metrics: Metric[], filters: Filter[]): Cell[][] {
  const { matches } = prepare(table, metrics);
  return table.rows.filter((row) => filters.every((f) => matches(f, row)));
}

export function runQuery(table: Table, metrics: Metric[], config: WidgetConfig): QueryResult {
  const { types, compiled, raw, num, matches } = prepare(table, metrics);
  const rows = table.rows.filter((row) => config.filters.every((f) => matches(f, row)));

  const aggregate = (group: Cell[][]) => aggregateRows(group, config.measure, (row, field) =>
    config.measure.agg === "count" || config.measure.agg === "distinct" ? raw(row, field) ?? num(row, field) : num(row, field),
  );

  // Scatter: one dot per row (evenly sampled when there are many).
  if (config.type === "scatter") {
    const xField = config.measure.field;
    const yField = config.y?.field;
    if (!xField || !yField) return { kind: "points", points: [], rows: rows.length, sampled: false };
    const all = rows.flatMap((row) => {
      const x = num(row, xField);
      const y = num(row, yField);
      return x === null || y === null ? [] : [{ x, y }];
    });
    const step = Math.max(1, Math.ceil(all.length / MAX_POINTS));
    return { kind: "points", points: all.filter((_, i) => i % step === 0), rows: rows.length, sampled: step > 1 };
  }

  const keyOf = (row: Cell[], g: { field: string; grain?: DateGrain }) => {
    if (types.get(g.field) === "date") {
      const d = toDate(raw(row, g.field));
      return d ? bucket(d, g.grain ?? "month") : null;
    }
    const v = raw(row, g.field);
    return v === null ? "(blank)" : String(v);
  };
  const groupRows = (g: { field: string; grain?: DateGrain }, source: Cell[][]) => {
    const groups = new Map<string, Cell[][]>();
    for (const row of source) {
      const key = keyOf(row, g);
      if (key === null) continue;
      const list = groups.get(key);
      if (list) list.push(row);
      else groups.set(key, [row]);
    }
    return groups;
  };
  const isDateField = (field: string) => types.get(field) === "date";

  // Bubble: per group, X = measure, Y = second measure, size = number of rows.
  if (config.type === "bubble" && config.groupBy) {
    const yAgg = config.y ?? { field: null, agg: "count" as const };
    const aggregateY = (group: Cell[][]) =>
      aggregateRows(group, yAgg, (row, field) => (yAgg.agg === "count" || yAgg.agg === "distinct" ? raw(row, field) ?? num(row, field) : num(row, field)));
    const points = [...groupRows(config.groupBy, rows).entries()]
      .map(([label, group]) => ({ label, x: aggregate(group), y: aggregateY(group), size: group.length }))
      .filter((p): p is { label: string; x: number; y: number; size: number } => p.x !== null && p.y !== null)
      .sort((a, b) => b.size - a.size)
      .slice(0, config.limit > 0 ? config.limit : 50);
    return { kind: "points", points, rows: rows.length, sampled: false };
  }

  // Box plot: the spread of a number column within each group.
  if (config.type === "box" && config.groupBy && config.measure.field) {
    const field = config.measure.field;
    const boxes = [...groupRows(config.groupBy, rows).entries()]
      .map(([label, group]) => boxStats(label, group.map((row) => num(row, field)).filter((v): v is number => v !== null)))
      .filter((b): b is BoxStats => b !== null);
    if (isDateField(config.groupBy.field)) boxes.sort((a, b) => a.label.localeCompare(b.label));
    else boxes.sort((a, b) => b.median - a.median);
    return { kind: "boxes", boxes: boxes.slice(0, config.limit > 0 ? config.limit : 20), rows: rows.length };
  }

  // Stacked / grouped / heatmap: group × split-by matrix. Splits beyond the top five fold into "Other".
  if (SPLIT_TYPES.includes(config.type) && config.groupBy && config.series) {
    const maxCols = config.type === "heatmap" ? 24 : 5;
    const byRow = groupRows(config.groupBy, rows);
    const colTotals = new Map<string, number>();
    for (const [key, group] of groupRows(config.series, rows)) colTotals.set(key, aggregate(group) ?? 0);
    const seriesIsDate = isDateField(config.series.field);
    const ranked = [...colTotals.keys()].sort((a, b) => (seriesIsDate ? a.localeCompare(b) : colTotals.get(b)! - colTotals.get(a)!));
    const kept = ranked.slice(0, maxCols);
    const hasOther = ranked.length > maxCols && config.type !== "heatmap";
    const colLabels = hasOther ? [...kept, "Other"] : kept;

    let rowEntries = [...byRow.entries()].map(([label, group]) => ({ label, group, total: aggregate(group) ?? 0 }));
    if (isDateField(config.groupBy.field)) rowEntries.sort((a, b) => a.label.localeCompare(b.label));
    else rowEntries.sort((a, b) => b.total - a.total);
    if (!isDateField(config.groupBy.field) && config.limit > 0) rowEntries = rowEntries.slice(0, config.limit);

    const keptSet = new Set(kept);
    const cells = rowEntries.map(({ group }) => {
      const split = groupRows(config.series!, group);
      const row = kept.map((col) => (split.has(col) ? aggregate(split.get(col)!) : null));
      if (hasOther) {
        const rest = [...split.entries()].filter(([k]) => !keptSet.has(k)).flatMap(([, g]) => g);
        row.push(rest.length ? aggregate(rest) : null);
      }
      return row;
    });
    return { kind: "matrix", rowLabels: rowEntries.map((e) => e.label), colLabels, cells, rows: rows.length };
  }

  if (!config.groupBy || config.type === "kpi") {
    const single: QueryResult = { kind: "single", value: aggregate(rows), rows: rows.length };
    if (config.type === "kpi" && config.compare && types.get(config.compare.dateField) === "date") {
      const { dateField, mode = "prev-month", range } = config.compare;
      const dateOf = (row: Cell[]) => toDate(raw(row, dateField));
      if ((mode === "prev-period" || mode === "last-year-period") && (range?.from || range?.to)) {
        // The comparison period lies outside the report's date filter, so start from all rows
        // that pass every other filter.
        const others = table.rows.filter((row) => config.filters.every((f) => f.field === dateField || matches(f, row)));
        single.trend = periodTrend(rows, others, dateOf, aggregate, mode, range);
      } else {
        single.trend = monthlyTrend(rows, dateOf, aggregate, mode === "last-year-month" ? 12 : 1);
      }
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
  // A map shows every state, so it ignores "top N".
  if (!isDate && config.type !== "map" && config.limit > 0) points = points.slice(0, config.limit);

  if (isDate && config.forecast && (config.type === "line" || config.type === "area")) {
    const projected = forecastSeries(points, config.forecast, grain ?? "month");
    if (projected) return { kind: "series", points, rows: rows.length, forecast: projected };
  }
  return { kind: "series", points, rows: rows.length };
}

const MAX_POINTS = 1500;

function boxStats(label: string, values: number[]): BoxStats | null {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const q = (p: number) => {
    const pos = (sorted.length - 1) * p;
    const lo = Math.floor(pos);
    return sorted[lo] + (sorted[Math.ceil(pos)] - sorted[lo]) * (pos - lo);
  };
  const q1 = q(0.25);
  const q3 = q(0.75);
  const fence = 1.5 * (q3 - q1);
  const inside = sorted.filter((v) => v >= q1 - fence && v <= q3 + fence);
  return {
    label,
    min: inside[0] ?? sorted[0],
    q1,
    median: q(0.5),
    q3,
    max: inside[inside.length - 1] ?? sorted[sorted.length - 1],
    outliers: sorted.length - inside.length,
    n: sorted.length,
  };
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

function monthlyTrend(
  rows: Cell[][],
  dateOf: (row: Cell[]) => Date | null,
  aggregate: (rows: Cell[][]) => number | null,
  monthsBack = 1,
): KpiTrend | undefined {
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
  const current = keys[keys.length - 1];
  const last = values[values.length - 1];
  // The month to compare with: the one before, or the same month a year earlier.
  const previous = monthsBack === 1 ? (keys.length > 1 ? keys[keys.length - 2] : null) : shiftMonth(current, -monthsBack);
  const prevValue = previous && months.has(previous) ? (aggregate(months.get(previous)!) ?? 0) : null;
  return {
    spark: values.slice(-12),
    change: prevValue ? (last - prevValue) / Math.abs(prevValue) : null,
    current,
    previous: prevValue === null ? null : previous,
    ...(prevValue === null && previous ? { missing: previous } : {}),
  };
}

function shiftMonth(key: string, by: number): string {
  const [y, m] = key.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + by, 1));
  return d.toISOString().slice(0, 7);
}

const DAY = 86_400_000;
const isoDay = (d: Date) => d.toISOString().slice(0, 10);

// The filtered date range vs the same-length period right before it, or the same dates a year earlier.
function periodTrend(
  current: Cell[][],
  candidates: Cell[][],
  dateOf: (row: Cell[]) => Date | null,
  aggregate: (rows: Cell[][]) => number | null,
  mode: "prev-period" | "last-year-period",
  range: { from: string; to: string } | undefined,
): KpiTrend | undefined {
  const dates = current.map(dateOf).filter((d): d is Date => d !== null);
  if (!dates.length) return undefined;
  const from = range?.from ? new Date(`${range.from}T00:00:00Z`) : new Date(Math.min(...dates.map(Number)));
  const to = range?.to ? new Date(`${range.to}T00:00:00Z`) : new Date(Math.max(...dates.map(Number)));
  let prevFrom: Date;
  let prevTo: Date;
  if (mode === "prev-period") {
    const days = Math.round((Date.UTC(to.getUTCFullYear(), to.getUTCMonth(), to.getUTCDate()) - Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), from.getUTCDate())) / DAY) + 1;
    prevTo = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), from.getUTCDate()) - DAY);
    prevFrom = new Date(prevTo.getTime() - (days - 1) * DAY);
  } else {
    prevFrom = new Date(Date.UTC(from.getUTCFullYear() - 1, from.getUTCMonth(), from.getUTCDate()));
    prevTo = new Date(Date.UTC(to.getUTCFullYear() - 1, to.getUTCMonth(), to.getUTCDate()));
  }
  const lo = isoDay(prevFrom);
  const hi = isoDay(prevTo);
  const previous = candidates.filter((row) => {
    const d = dateOf(row);
    if (!d) return false;
    const v = isoDay(d);
    return v >= lo && v <= hi;
  });
  const now = aggregate(current) ?? 0;
  const before = previous.length ? (aggregate(previous) ?? 0) : null;
  const monthly = monthlyTrend(current, dateOf, aggregate);
  return {
    spark: monthly?.spark ?? [],
    change: before ? (now - before) / Math.abs(before) : null,
    current: isoDay(from).slice(0, 7),
    previous: before === null ? null : lo.slice(0, 7),
    labels: { current: rangeLabel(isoDay(from), isoDay(to)), previous: rangeLabel(lo, hi) },
  };
}

function rangeLabel(from: string, to: string): string {
  const fmt = (iso: string, year: boolean) =>
    new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: year ? "numeric" : undefined, timeZone: "UTC" });
  return from === to ? fmt(from, true) : `${fmt(from, from.slice(0, 4) !== to.slice(0, 4))} – ${fmt(to, true)}`;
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

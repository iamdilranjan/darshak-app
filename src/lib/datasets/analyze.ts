// Turns a parsed table into column statistics, plain-language insights and
// ready-to-render chart data. Pure and deterministic, so it runs in the browser
// at upload time and is easy to test.

import { plainNumber, type Cell, type ColumnInfo, type ColumnType } from "@/lib/datasets/parse";

export const ANALYSIS_VERSION = 1;

export type NumericStats = {
  kind: "numeric";
  min: number;
  max: number;
  mean: number;
  median: number;
  sum: number;
  stdDev: number;
  outliers: number;
};
export type DateStats = { kind: "date"; min: string; max: string; spanDays: number };
export type CategoryStats = { kind: "category"; top: { value: string; count: number }[] };
export type ColumnStats = NumericStats | DateStats | CategoryStats;

export type InsightTone = "positive" | "negative" | "neutral" | "warning";
export type Insight = {
  kind: "summary" | "trend" | "top" | "correlation" | "outlier" | "missing" | "forecast";
  title: string;
  detail: string;
  tone: InsightTone;
};

export type ChartPoint = { label: string; value: number };
export type ChartSpec = {
  id: string;
  kind: "line" | "bar" | "histogram";
  title: string;
  description: string;
  valueLabel: string;
  data: ChartPoint[];
};

export type Analysis = {
  version: number;
  measure: string | null;
  dateColumn: string | null;
  stats: Record<string, ColumnStats>;
  insights: Insight[];
  charts: ChartSpec[];
};

// Headline measure, best first. Totals add up meaningfully; prices and rates don't,
// so they only win when nothing else fits.
const MEASURE_PRIORITY = [
  /revenue|sales|gmv|turnover/i,
  /amount|total|profit|income|value|spend|cost/i,
  /qty|quantity|units|count|orders/i,
  /price|rate|score/i,
];
const MEASURE_HINT = new RegExp(MEASURE_PRIORITY.map((r) => r.source).join("|"), "i");
const ID_HINT = /(^|[\s_-])(id|code|no|number|#|key)$|^id[\s_-]|uuid|phone|pin|zip|e-?mail/i;

// Columns that identify rows (IDs, codes, emails) rather than group them.
export function isIdLikeName(name: string) {
  return ID_HINT.test(name.trim());
}

export function analyzeDataset({ columns, rows }: { columns: ColumnInfo[]; rows: Cell[][] }): Analysis {
  const rowCount = rows.length;
  const values = (i: number) => rows.map((r) => r[i] ?? null);

  const numeric: { col: ColumnInfo; index: number; nums: number[] }[] = [];
  const stats: Record<string, ColumnStats> = {};

  columns.forEach((col, i) => {
    if (isNumericType(col.type)) {
      const nums = values(i).map(toNumber).filter((n): n is number => n !== null);
      if (nums.length) {
        stats[col.name] = numericStats(nums);
        numeric.push({ col, index: i, nums });
      }
    } else if (col.type === "date") {
      const dates = values(i).map(toDate).filter((d): d is Date => d !== null);
      if (dates.length) stats[col.name] = dateStats(dates);
    } else if (col.uniqueCount <= Math.max(50, rowCount * 0.5)) {
      stats[col.name] = { kind: "category", top: topValues(values(i), 10) };
    }
  });

  const measures = numeric.filter(({ col }) => !looksLikeId(col, rowCount));
  const measure =
    MEASURE_PRIORITY.map((hint) => measures.find(({ col }) => hint.test(col.name))).find(Boolean) ??
    measures[0] ??
    null;

  const dateIndex = columns.findIndex((c) => c.type === "date" && stats[c.name]?.kind === "date");
  const dateCol = dateIndex >= 0 ? columns[dateIndex] : null;

  const dimensions = columns
    .map((col, index) => ({ col, index }))
    .filter(({ col }) => (col.type === "text" || col.type === "boolean") && col.uniqueCount >= 2 && col.uniqueCount <= 30)
    .filter(({ col }) => !looksLikeId(col, rowCount))
    .slice(0, 2);

  const insights: Insight[] = [];
  const charts: ChartSpec[] = [];

  // Summary
  insights.push({
    kind: "summary",
    title: `${fmtInt(rowCount)} rows across ${columns.length} columns`,
    detail: measure
      ? `${measure.col.name} totals ${fmtNum((stats[measure.col.name] as NumericStats).sum)}, averaging ${fmtNum(
          (stats[measure.col.name] as NumericStats).mean,
        )} per row.`
      : "No numeric measure found, so charts show row counts.",
    tone: "neutral",
  });

  // Trend over time
  if (dateCol) {
    const dateStat = stats[dateCol.name] as DateStats;
    const byDay = dateStat.spanDays <= 62;
    const series = groupByPeriod(rows, dateIndex, measure?.index ?? null, byDay ? "day" : "month");
    if (series.length >= 2) {
      const what = measure ? measure.col.name : "Rows";
      charts.push({
        id: "trend",
        kind: "line",
        title: `${what} over time`,
        description: `${measure ? "Total" : "Count"} per ${byDay ? "day" : "month"}, by ${dateCol.name}`,
        valueLabel: what,
        data: series,
      });
      const trend = describeTrend(series, what, byDay ? "day" : "month");
      if (trend) insights.push(trend);
    }
  }

  // Breakdown by category
  for (const { col, index } of dimensions) {
    const data = groupByCategory(rows, index, measure?.index ?? null, 10);
    if (data.length < 2) continue;
    const what = measure ? measure.col.name : "Rows";
    charts.push({
      id: `by-${col.name}`,
      kind: "bar",
      title: `${what} by ${col.name}`,
      description: `${measure ? "Total" : "Count"} for each ${col.name}`,
      valueLabel: what,
      data,
    });
    const total = data.reduce((s, d) => s + d.value, 0);
    const top = data[0];
    if (total > 0 && top.label !== "Other") {
      insights.push({
        kind: "top",
        title: `${top.label} leads ${col.name}`,
        detail: `${top.label} accounts for ${fmtPct(top.value / total)} of ${what.toLowerCase() === "rows" ? "all rows" : `total ${what}`} (${fmtNum(top.value)}).`,
        tone: "neutral",
      });
    }
  }

  // Distribution of the main measure
  if (measure) {
    const hist = histogram(measure.nums, 10);
    if (hist.length >= 3) {
      charts.push({
        id: "distribution",
        kind: "histogram",
        title: `Distribution of ${measure.col.name}`,
        description: `How many rows fall in each ${measure.col.name} range`,
        valueLabel: "Rows",
        data: hist,
      });
    }
    const s = stats[measure.col.name] as NumericStats;
    if (s.outliers > 0) {
      insights.push({
        kind: "outlier",
        title: `${fmtInt(s.outliers)} unusual ${measure.col.name} values`,
        detail: `These rows sit far outside the typical range (median ${fmtNum(s.median)}). Worth checking for errors or one-off events.`,
        tone: "warning",
      });
    }
  }

  // Strongest relationship between two measures
  const corr = strongestCorrelation(measures.slice(0, 10), rows);
  if (corr) {
    insights.push({
      kind: "correlation",
      title: `${corr.a} and ${corr.b} move ${corr.r > 0 ? "together" : "in opposite directions"}`,
      detail: `Correlation of ${corr.r.toFixed(2)}: rows with a higher ${corr.a} tend to have a ${corr.r > 0 ? "higher" : "lower"} ${corr.b}.`,
      tone: "neutral",
    });
  }

  // Data quality
  const gappy = columns.filter((c) => rowCount > 0 && c.nullCount / rowCount >= 0.1);
  if (gappy.length) {
    insights.push({
      kind: "missing",
      title: `Missing values in ${gappy.length} column${gappy.length > 1 ? "s" : ""}`,
      detail: gappy
        .slice(0, 3)
        .map((c) => `${c.name} (${fmtPct(c.nullCount / rowCount)} empty)`)
        .join(", ") + (gappy.length > 3 ? ", …" : "") + ".",
      tone: "warning",
    });
  }

  // Fallback chart when there's nothing else to show
  if (!charts.length && !measure) {
    const cat = columns.findIndex((c) => stats[c.name]?.kind === "category");
    if (cat >= 0) {
      charts.push({
        id: `by-${columns[cat].name}`,
        kind: "bar",
        title: `Rows by ${columns[cat].name}`,
        description: `Count for each ${columns[cat].name}`,
        valueLabel: "Rows",
        data: groupByCategory(rows, cat, null, 10),
      });
    }
  }

  return {
    version: ANALYSIS_VERSION,
    measure: measure?.col.name ?? null,
    dateColumn: dateCol?.name ?? null,
    stats,
    insights,
    charts,
  };
}

// ---------- helpers ----------

function isNumericType(type: ColumnType) {
  return type === "integer" || type === "number";
}

function looksLikeId(col: ColumnInfo, rowCount: number) {
  if (ID_HINT.test(col.name.trim())) return true;
  return col.type === "integer" && rowCount > 20 && col.uniqueCount === rowCount - col.nullCount && !MEASURE_HINT.test(col.name);
}

export function toNumber(cell: Cell): number | null {
  if (typeof cell === "number") return Number.isFinite(cell) ? cell : null;
  if (typeof cell !== "string") return null;
  const plain = plainNumber(cell);
  const n = plain === null ? NaN : Number(plain.replace(/%$/, ""));
  return Number.isFinite(n) ? n : null;
}

export function toDate(cell: Cell): Date | null {
  if (typeof cell !== "string") return null;
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(cell);
  if (iso) return utc(+iso[1], +iso[2], +iso[3]);
  // d/m/y (India and most of the world); if the first part can't be a day, read it as m/d/y.
  const dmy = /^(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})$/.exec(cell);
  if (dmy) {
    let [a, b] = [+dmy[1], +dmy[2]];
    const year = dmy[3].length === 2 ? 2000 + +dmy[3] : +dmy[3];
    if (b > 12 && a <= 12) [a, b] = [b, a];
    return utc(year, b, a);
  }
  return null;
}

function utc(y: number, m: number, d: number) {
  const date = new Date(Date.UTC(y, m - 1, d));
  return Number.isNaN(date.getTime()) || date.getUTCMonth() !== m - 1 ? null : date;
}

function numericStats(nums: number[]): NumericStats {
  const sorted = [...nums].sort((a, b) => a - b);
  const n = sorted.length;
  const sum = sorted.reduce((s, v) => s + v, 0);
  const mean = sum / n;
  const variance = sorted.reduce((s, v) => s + (v - mean) ** 2, 0) / n;
  const q1 = quantile(sorted, 0.25);
  const q3 = quantile(sorted, 0.75);
  const iqr = q3 - q1;
  const outliers = iqr > 0 ? sorted.filter((v) => v < q1 - 1.5 * iqr || v > q3 + 1.5 * iqr).length : 0;
  return {
    kind: "numeric",
    min: sorted[0],
    max: sorted[n - 1],
    mean,
    median: quantile(sorted, 0.5),
    sum,
    stdDev: Math.sqrt(variance),
    outliers,
  };
}

function quantile(sorted: number[], q: number) {
  const pos = (sorted.length - 1) * q;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
}

function dateStats(dates: Date[]): DateStats {
  let min = dates[0];
  let max = dates[0];
  for (const d of dates) {
    if (d < min) min = d;
    if (d > max) max = d;
  }
  return {
    kind: "date",
    min: min.toISOString().slice(0, 10),
    max: max.toISOString().slice(0, 10),
    spanDays: Math.round((max.getTime() - min.getTime()) / 86_400_000),
  };
}

function topValues(cells: Cell[], limit: number) {
  const counts = new Map<string, number>();
  for (const c of cells) if (c !== null) counts.set(String(c), (counts.get(String(c)) ?? 0) + 1);
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([value, count]) => ({ value, count }));
}

function groupByCategory(rows: Cell[][], dimIndex: number, measureIndex: number | null, limit: number): ChartPoint[] {
  const totals = new Map<string, number>();
  for (const row of rows) {
    const key = row[dimIndex] === null || row[dimIndex] === undefined ? "(blank)" : String(row[dimIndex]);
    const add = measureIndex === null ? 1 : (toNumber(row[measureIndex] ?? null) ?? 0);
    totals.set(key, (totals.get(key) ?? 0) + add);
  }
  const sorted = [...totals.entries()].sort((a, b) => b[1] - a[1]);
  const head = sorted.slice(0, limit).map(([label, value]) => ({ label, value: round(value) }));
  const rest = sorted.slice(limit).reduce((s, [, v]) => s + v, 0);
  return rest > 0 ? [...head, { label: "Other", value: round(rest) }] : head;
}

function groupByPeriod(
  rows: Cell[][],
  dateIndex: number,
  measureIndex: number | null,
  period: "day" | "month",
): ChartPoint[] {
  const totals = new Map<string, number>();
  for (const row of rows) {
    const d = toDate(row[dateIndex] ?? null);
    if (!d) continue;
    const key = period === "day" ? d.toISOString().slice(0, 10) : d.toISOString().slice(0, 7);
    const add = measureIndex === null ? 1 : (toNumber(row[measureIndex] ?? null) ?? 0);
    totals.set(key, (totals.get(key) ?? 0) + add);
  }
  return [...totals.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([label, value]) => ({ label, value: round(value) }));
}

function describeTrend(series: ChartPoint[], what: string, period: "day" | "month"): Insight | null {
  // Compare the latest period with the one before it.
  const last = series[series.length - 1];
  const prev = series[series.length - 2];
  if (!prev || prev.value === 0) return null;
  const change = (last.value - prev.value) / Math.abs(prev.value);
  const best = series.reduce((a, b) => (b.value > a.value ? b : a));
  const up = change >= 0;
  return {
    kind: "trend",
    title: `${what} ${up ? "up" : "down"} ${fmtPct(Math.abs(change))} in ${periodLabel(last.label, period)}`,
    detail: `Compared with ${periodLabel(prev.label, period)}. The highest ${period} was ${periodLabel(best.label, period)} at ${fmtNum(best.value)}.`,
    tone: Math.abs(change) < 0.02 ? "neutral" : up ? "positive" : "negative",
  };
}

export function periodLabel(key: string, period: "day" | "month") {
  const [y, m, d] = key.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d || 1));
  return date.toLocaleDateString("en-IN", period === "day" ? { day: "numeric", month: "short" } : { month: "short", year: "numeric", timeZone: "UTC" });
}

function histogram(nums: number[], bins: number): ChartPoint[] {
  const min = Math.min(...nums);
  const max = Math.max(...nums);
  if (min === max) return [];
  const width = (max - min) / bins;
  const counts = new Array(bins).fill(0);
  for (const v of nums) counts[Math.min(bins - 1, Math.floor((v - min) / width))]++;
  return counts.map((value, i) => ({ label: `${fmtNum(min + i * width)}–${fmtNum(min + (i + 1) * width)}`, value }));
}

function strongestCorrelation(measures: { col: ColumnInfo; index: number }[], rows: Cell[][]) {
  let best: { a: string; b: string; r: number } | null = null;
  for (let i = 0; i < measures.length; i++) {
    for (let j = i + 1; j < measures.length; j++) {
      const xs: number[] = [];
      const ys: number[] = [];
      for (const row of rows) {
        const x = toNumber(row[measures[i].index] ?? null);
        const y = toNumber(row[measures[j].index] ?? null);
        if (x !== null && y !== null) {
          xs.push(x);
          ys.push(y);
        }
      }
      const r = pearson(xs, ys);
      if (r !== null && Math.abs(r) >= 0.5 && (!best || Math.abs(r) > Math.abs(best.r))) {
        best = { a: measures[i].col.name, b: measures[j].col.name, r };
      }
    }
  }
  return best;
}

function pearson(xs: number[], ys: number[]) {
  const n = xs.length;
  if (n < 10) return null;
  const mx = xs.reduce((s, v) => s + v, 0) / n;
  const my = ys.reduce((s, v) => s + v, 0) / n;
  let num = 0;
  let dx = 0;
  let dy = 0;
  for (let k = 0; k < n; k++) {
    num += (xs[k] - mx) * (ys[k] - my);
    dx += (xs[k] - mx) ** 2;
    dy += (ys[k] - my) ** 2;
  }
  return dx === 0 || dy === 0 ? null : num / Math.sqrt(dx * dy);
}

function round(v: number) {
  return Math.round(v * 100) / 100;
}

// ---------- formatting (Indian grouping, compact for big numbers) ----------

export function fmtNum(v: number) {
  const abs = Math.abs(v);
  if (abs >= 1e7) return `${(v / 1e7).toFixed(abs >= 1e8 ? 0 : 1)}Cr`;
  if (abs >= 1e5) return `${(v / 1e5).toFixed(abs >= 1e6 ? 0 : 1)}L`;
  return v.toLocaleString("en-IN", { maximumFractionDigits: abs >= 100 ? 0 : 2 });
}

export function fmtInt(v: number) {
  return v.toLocaleString("en-IN");
}

export function fmtPct(v: number) {
  return `${(v * 100).toFixed(v >= 0.1 ? 0 : 1)}%`;
}

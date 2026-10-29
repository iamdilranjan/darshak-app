import { isIdLikeName } from "@/lib/datasets/analyze";
import { bucketLabel, defaultConfig, runQuery, type Aggregation, type Filter, type Metric, type Table } from "@/lib/query/engine";

export type DriverItem = { label: string; current: number; previous: number; delta: number; share: number | null };
export type DriverDim = { field: string; items: DriverItem[]; explained: number };
export type DriverReport = {
  measure: string;
  current: { period: string; label: string; value: number };
  previous: { period: string; label: string; value: number };
  change: number;
  changePct: number | null;
  dims: DriverDim[];
};

const TOP = 6;

// "Why did revenue change?": compares two months and, for each category column,
// finds the groups that moved the total most. Additive measures (sum, count) only.
export function findDrivers(
  table: Table,
  metrics: Metric[],
  opts: {
    measure: { field: string | null; agg: Aggregation };
    dateField: string;
    filters?: Filter[];
    current?: string;
    previous?: string;
  },
): DriverReport {
  const filters = opts.filters ?? [];
  const measureName = opts.measure.field ?? "Rows";

  // Which months to compare: the ones asked for, or the latest month and the one before.
  let { current, previous } = opts;
  if (!current || !previous) {
    const monthly = runQuery(table, metrics, defaultConfig({ type: "line", title: "", measure: opts.measure, groupBy: { field: opts.dateField, grain: "month" }, filters }));
    const months = monthly.kind === "series" ? monthly.points.map((p) => p.label) : [];
    if (months.length < 2) throw new Error("Need at least two months of data to explain a change.");
    current ??= months[months.length - 1];
    previous ??= current === months[months.length - 1] ? months[months.length - 2] : months[months.indexOf(current) - 1];
    if (!previous) throw new Error(`There is no month before ${current} to compare with.`);
  }

  const inMonth = (m: string): Filter[] => [...filters, { field: opts.dateField, op: "eq", value: m }];
  const total = (m: string) => {
    const r = runQuery(table, metrics, defaultConfig({ type: "kpi", title: "", measure: opts.measure, groupBy: null, filters: inMonth(m) }));
    return r.kind === "single" ? (r.value ?? 0) : 0;
  };
  const byGroup = (field: string, m: string) => {
    const r = runQuery(table, metrics, { ...defaultConfig({ type: "bar", title: "", measure: opts.measure, groupBy: { field }, filters: inMonth(m) }), limit: 0 });
    return new Map(r.kind === "series" ? r.points.map((p) => [p.label, p.value]) : []);
  };

  const cur = total(current);
  const prev = total(previous);
  const change = cur - prev;

  const dimColumns = table.columns
    .filter((c) => (c.type === "text" || c.type === "boolean") && c.name !== opts.dateField && !isIdLikeName(c.name))
    .filter((c) => {
      const distinct = c.uniqueCount || new Set(table.rows.map((r) => r[table.columns.indexOf(c)])).size;
      return distinct >= 2 && distinct <= 60;
    })
    .slice(0, 5);

  const dims: DriverDim[] = dimColumns.map((c) => {
    const now = byGroup(c.name, current!);
    const before = byGroup(c.name, previous!);
    const labels = new Set([...now.keys(), ...before.keys()]);
    const items = [...labels]
      .map((label) => {
        const a = now.get(label) ?? 0;
        const b = before.get(label) ?? 0;
        return { label, current: a, previous: b, delta: a - b, share: change ? (a - b) / change : null };
      })
      .sort((x, y) => Math.abs(y.delta) - Math.abs(x.delta));
    // How concentrated the change is: the top groups' share of all movement in this column.
    const movement = items.reduce((s, i) => s + Math.abs(i.delta), 0);
    const explained = movement ? items.slice(0, 3).reduce((s, i) => s + Math.abs(i.delta), 0) / movement : 0;
    return { field: c.name, items: items.slice(0, TOP), explained };
  });
  dims.sort((a, b) => Math.abs(b.items[0]?.delta ?? 0) - Math.abs(a.items[0]?.delta ?? 0));

  return {
    measure: measureName,
    current: { period: current, label: bucketLabel(current), value: cur },
    previous: { period: previous, label: bucketLabel(previous), value: prev },
    change,
    changePct: prev ? change / Math.abs(prev) : null,
    dims,
  };
}

// The waterfall shown to the user: last month's total, each top group's change, then this month.
export function driverSteps(report: DriverReport, dim: DriverDim): { label: string; value: number }[] {
  const shown = dim.items.slice(0, TOP);
  const rest = report.change - shown.reduce((s, i) => s + i.delta, 0);
  return [
    { label: report.previous.label, value: report.previous.value },
    ...shown.map((i) => ({ label: i.label, value: i.delta })),
    ...(Math.abs(rest) > 1e-9 ? [{ label: "Everything else", value: rest }] : []),
  ];
}

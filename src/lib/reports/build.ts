// Picks a report's starting KPIs and charts from the dataset's analysis.
// Works for any data: money columns get ₹ totals, otherwise counts and categories.

import { isIdLikeName, type Analysis } from "@/lib/datasets/analyze";
import type { ColumnInfo } from "@/lib/datasets/parse";
import { defaultConfig, type WidgetConfig } from "@/lib/query/engine";
import { looksLikeStates } from "@/lib/geo/india";

export type ReportWidget = { config: WidgetConfig; place: { x: number; y: number; w: number; h: number } };

const MONEY = /revenue|sales|amount|total|price|cost|profit|income|spend|value|gmv|₹|inr|rs\b/i;
const KPI_H = 3;
const CHART_H = 7;

export function buildReportWidgets(analysis: Analysis | null, columns: ColumnInfo[]): ReportWidget[] {
  const measure = analysis?.measure ?? null;
  const dateField = analysis?.dateColumn ?? null;
  const format = measure && MONEY.test(measure) ? "currency" : "number";
  const compare = dateField ? { dateField } : undefined;

  const dimColumns = columns.filter(
    (c) => (c.type === "text" || c.type === "boolean") && c.uniqueCount >= 2 && c.uniqueCount <= 30 && !isIdLikeName(c.name),
  );
  const dims = dimColumns.map((c) => c.name);
  const otherNumber = columns.find(
    (c) => (c.type === "number" || c.type === "integer") && c.name !== measure && !/\bid$|^id\b|code/i.test(c.name),
  );

  const kpis: WidgetConfig[] = [];
  if (measure) {
    kpis.push(defaultConfig({ type: "kpi", title: `Total ${measure}`, measure: { field: measure, agg: "sum" }, format, color: 1, compare }));
  }
  kpis.push(defaultConfig({ type: "kpi", title: "Records", measure: { field: null, agg: "count" }, color: 2, compare }));
  if (measure) {
    kpis.push(defaultConfig({ type: "kpi", title: `Average ${measure}`, measure: { field: measure, agg: "avg" }, format, color: 4, compare }));
  }
  if (otherNumber && kpis.length < 4) {
    kpis.push(
      defaultConfig({
        type: "kpi",
        title: `Total ${otherNumber.name}`,
        measure: { field: otherNumber.name, agg: "sum" },
        format: MONEY.test(otherNumber.name) ? "currency" : "number",
        color: 3,
        compare,
      }),
    );
  }
  if (dims[0] && kpis.length < 4) {
    kpis.push(defaultConfig({ type: "kpi", title: `${dims[0]} count`, measure: { field: dims[0], agg: "distinct" }, color: 5 }));
  }

  const value = measure ? { field: measure, agg: "sum" as const } : { field: null, agg: "count" as const };
  const valueName = measure ? measure : "Records";
  const charts: { config: WidgetConfig; w: number }[] = [];
  if (dateField) {
    charts.push({
      config: defaultConfig({
        type: "line",
        title: `${valueName} over time`,
        measure: value,
        groupBy: { field: dateField, grain: "month" },
        format,
        color: 1,
        forecast: 3,
      }),
      w: 12,
    });
  }
  dimColumns.slice(0, 3).forEach((dim, i) => {
    // The first breakdown is a ranking; later ones with few values read better as a share of the whole.
    // A column of Indian states reads best on the map.
    const type = looksLikeStates(dim.sample) && dim.uniqueCount >= 3 ? "map" : i > 0 && dim.uniqueCount <= 6 ? "donut" : "bar";
    charts.push({
      config: defaultConfig({ type, title: `${valueName} by ${dim.name}`, measure: value, groupBy: { field: dim.name }, format, color: [1, 2, 4][i] }),
      w: 6,
    });
  });
  if (measure) {
    charts.push({
      config: defaultConfig({
        type: "histogram",
        title: `Distribution of ${measure}`,
        measure: { field: null, agg: "count" },
        groupBy: { field: measure, bins: 12 },
        color: 2,
      }),
      w: 6,
    });
  }

  // Lay out: KPIs share the first row, then charts two per row (full-width trend first).
  const widgets: ReportWidget[] = [];
  const kpiW = Math.floor(12 / Math.max(1, kpis.length));
  kpis.slice(0, 4).forEach((config, i) => widgets.push({ config, place: { x: i * kpiW, y: 0, w: kpiW, h: KPI_H } }));

  let x = 0;
  let y = KPI_H;
  for (const { config, w } of charts) {
    if (x + w > 12) {
      x = 0;
      y += CHART_H;
    }
    widgets.push({ config, place: { x, y, w, h: CHART_H } });
    x += w;
  }
  // A lone half-width chart on the last row stretches to full width.
  const last = widgets[widgets.length - 1];
  if (last && last.config.type !== "kpi" && last.place.x === 0 && last.place.w === 6) last.place.w = 12;
  return widgets;
}

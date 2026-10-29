// A share link's snapshot: the report's computed KPIs, charts and summary at the
// moment of sharing. Contains results only — never raw rows.

import type { LayoutItem, Widget } from "@/lib/dashboards/types";
import type { Analysis, Insight } from "@/lib/datasets/analyze";
import { defaultConfig, runQuery, type Filter, type Metric, type QueryResult, type Table, type WidgetConfig } from "@/lib/query/engine";

export const SNAPSHOT_VERSION = 1;

export type ShareSnapshot = {
  version: number;
  name: string;
  rowCount: number;
  columnCount: number;
  filters: string;
  summary: { title: string; detail: string } | null;
  insights: Insight[];
  widgets: { config: WidgetConfig; result: QueryResult; place: Omit<LayoutItem, "i"> }[];
};

export function buildSnapshot({
  name,
  table,
  metrics,
  analysis,
  widgets,
  layout,
  filters,
  filterText,
}: {
  name: string;
  table: Table;
  metrics: Metric[];
  analysis: Analysis | null;
  widgets: Widget[];
  layout: LayoutItem[];
  filters: Filter[];
  filterText: string;
}): ShareSnapshot {
  // The summary describes the whole file, so a filtered share leaves it out —
  // otherwise it could reveal data outside the shared view.
  const [summary, ...rest] = filters.length ? [] : (analysis?.insights ?? []);
  return {
    version: SNAPSHOT_VERSION,
    name,
    // Rows in the shared (filtered) view, not the whole file.
    rowCount: runQuery(table, metrics, defaultConfig({ type: "kpi", filters })).rows,
    columnCount: table.columns.length,
    filters: filterText,
    summary: summary ? { title: summary.title, detail: summary.detail } : null,
    insights: rest.filter((i) => i.kind !== "missing").slice(0, 3),
    widgets: [...layout]
      .sort((a, b) => a.y - b.y || a.x - b.x)
      .flatMap((place) => {
        const widget = widgets.find((w) => w.id === place.i);
        if (!widget) return [];
        const config = { ...widget.config, filters: [...widget.config.filters, ...filters] };
        return [{ config: widget.config, result: runQuery(table, metrics, config), place: { x: place.x, y: place.y, w: place.w, h: place.h } }];
      }),
  };
}

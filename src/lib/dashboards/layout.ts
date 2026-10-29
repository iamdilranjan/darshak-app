import type { LayoutItem, Widget } from "@/lib/dashboards/queries";
import type { WidgetConfig } from "@/lib/query/engine";

export const COLS = 12;

export function placeNew(widget: Pick<Widget, "id"> & { config: Pick<WidgetConfig, "type"> }, layout: LayoutItem[]): LayoutItem {
  const kpi = widget.config.type === "kpi";
  const w = kpi ? 3 : 6;
  const bottom = layout.reduce((max, l) => Math.max(max, l.y + l.h), 0);
  // Fill the last row if there's room, otherwise start a new one.
  const lastRow = layout.filter((l) => l.y + l.h === bottom);
  const usedX = lastRow.reduce((max, l) => Math.max(max, l.x + l.w), 0);
  const fits = lastRow.length > 0 && usedX + w <= COLS && lastRow.every((l) => l.h === (kpi ? 3 : 7));
  return { i: widget.id, x: fits ? usedX : 0, y: fits ? lastRow[0].y : bottom, w, h: kpi ? 3 : 7 };
}

// Widgets missing from the saved layout (e.g. added elsewhere) get a spot at the bottom.
export function withAllWidgets(layout: LayoutItem[], widgets: Widget[]) {
  const ids = new Set(widgets.map((w) => w.id));
  const next = layout.filter((l) => ids.has(l.i));
  for (const w of widgets) if (!next.some((l) => l.i === w.id)) next.push(placeNew(w, next));
  return next;
}

export function sameLayout(a: LayoutItem[], b: LayoutItem[]) {
  if (a.length !== b.length) return false;
  const byId = new Map(b.map((l) => [l.i, l]));
  return a.every((l) => {
    const o = byId.get(l.i);
    return o && o.x === l.x && o.y === l.y && o.w === l.w && o.h === l.h;
  });
}

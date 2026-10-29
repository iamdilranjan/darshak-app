"use client";

import "react-grid-layout/css/styles.css";
import "react-resizable/css/styles.css";

import { GripVerticalIcon, Settings2Icon, SparklesIcon, Trash2Icon } from "lucide-react";
import { useMemo } from "react";
import ReactGridLayout, { useContainerWidth, type Layout } from "react-grid-layout";

import { WidgetView } from "@/components/dashboards/widget-view";
import { Button } from "@/components/ui/button";
import type { DatasetOption, LayoutItem, Widget } from "@/lib/dashboards/types";
import { COLS } from "@/lib/dashboards/layout";
import { useTable } from "@/lib/datasets/use-table";
import { type CompareMode, runQuery, type Filter, type WidgetConfig } from "@/lib/query/engine";
import { cn } from "@/lib/utils";

const ROW_HEIGHT = 40;
const MOBILE_BREAKPOINT = 640;

export type ReportCompare = { mode: CompareMode; range?: { from: string; to: string } };

export function ReportGrid({
  widgets,
  layout,
  dataset,
  filters,
  compare,
  editing,
  onLayoutChange,
  onEdit,
  onDelete,
  onExplain,
}: {
  widgets: Widget[];
  layout: LayoutItem[];
  dataset: DatasetOption;
  filters: Filter[];
  compare?: ReportCompare;
  editing: boolean;
  onLayoutChange: (layout: LayoutItem[]) => void;
  onEdit: (widget: Widget) => void;
  onDelete: (id: string) => void;
  onExplain?: (widget: Widget) => void;
}) {
  const { width, containerRef, mounted } = useContainerWidth();
  const mobile = mounted && width < MOBILE_BREAKPOINT;

  const card = (widget: Widget) => (
    <WidgetCard
      widget={widget}
      dataset={dataset}
      filters={filters}
      compare={compare}
      editing={editing}
      onEdit={() => onEdit(widget)}
      onDelete={() => onDelete(widget.id)}
      onExplain={onExplain ? () => onExplain(widget) : undefined}
    />
  );

  return (
    <div ref={containerRef} className={cn("dashboard-grid", editing && "is-editing")}>
      {mobile ? (
        <div className="flex flex-col gap-4">
          {[...layout]
            .sort((a, b) => a.y - b.y || a.x - b.x)
            .map((item) => {
              const widget = widgets.find((w) => w.id === item.i);
              return widget ? (
                <div key={widget.id} style={{ height: item.h * ROW_HEIGHT + (item.h - 1) * 16 }}>
                  {card(widget)}
                </div>
              ) : null;
            })}
        </div>
      ) : (
        mounted && (
          <ReactGridLayout
            width={width}
            layout={layout}
            gridConfig={{ cols: COLS, rowHeight: ROW_HEIGHT, margin: [16, 16], containerPadding: [0, 0] }}
            dragConfig={{ enabled: editing, handle: ".widget-drag" }}
            resizeConfig={{ enabled: editing, handles: ["se"] }}
            onLayoutChange={(next: Layout) => onLayoutChange(next.map(({ i, x, y, w, h }) => ({ i, x, y, w, h })))}
          >
            {widgets.map((widget) => (
              <div key={widget.id}>{card(widget)}</div>
            ))}
          </ReactGridLayout>
        )
      )}
    </div>
  );
}

function WidgetCard({
  widget,
  dataset,
  filters,
  compare,
  editing,
  onEdit,
  onDelete,
  onExplain,
}: {
  widget: Widget;
  dataset: DatasetOption;
  filters: Filter[];
  compare?: ReportCompare;
  editing: boolean;
  onEdit: () => void;
  onDelete: () => void;
  onExplain?: () => void;
}) {
  return (
    <div
      className={cn(
        "flex h-full flex-col rounded-md border bg-card shadow-card",
        editing ? "border-dashed border-primary/40" : "border-border",
      )}
    >
      <div className="flex items-center gap-1 py-2 pr-2 pl-3">
        {editing && (
          <button
            type="button"
            className="widget-drag -ml-1 cursor-grab rounded p-1 text-muted-foreground hover:bg-muted active:cursor-grabbing"
            aria-label="Drag to move"
          >
            <GripVerticalIcon className="size-4" />
          </button>
        )}
        <p className="min-w-0 flex-1 truncate text-sm font-medium text-muted-foreground">{widget.config.title}</p>
        {!editing && onExplain && (
          <button
            type="button"
            onClick={onExplain}
            aria-label={`Explain ${widget.config.title}`}
            title="Explain with AI"
            className="flex items-center gap-1 rounded px-1.5 py-1 text-xs font-medium text-muted-foreground opacity-70 transition hover:bg-accent hover:text-accent-foreground hover:opacity-100 print:hidden"
          >
            <SparklesIcon className="size-3.5" />
            <span className="hidden lg:inline">Explain</span>
          </button>
        )}
        {editing && (
          <>
            <Button variant="ghost" size="icon" className="size-7" aria-label="Edit" onClick={onEdit}>
              <Settings2Icon className="size-4" />
            </Button>
            <Button variant="ghost" size="icon" className="size-7" aria-label="Remove" onClick={onDelete}>
              <Trash2Icon className="size-4" />
            </Button>
          </>
        )}
      </div>
      <div className="min-h-0 flex-1 px-3 pb-3">
        <WidgetBody config={widget.config} dataset={dataset} filters={filters} compare={compare} />
      </div>
    </div>
  );
}

function WidgetBody({
  config,
  dataset,
  filters,
  compare,
}: {
  config: WidgetConfig;
  dataset: DatasetOption;
  filters: Filter[];
  compare?: ReportCompare;
}) {
  const ref = useMemo(
    () => ({ id: dataset.id, name: dataset.name, filePath: dataset.filePath, fileName: dataset.fileName, columns: dataset.columns }),
    [dataset],
  );
  const state = useTable(ref);
  const result = useMemo(() => {
    if (state.status !== "ready") return null;
    try {
      // Report-wide filters apply on top of the widget's own filters; the report's
      // comparison choice decides what KPI cards compare against.
      return runQuery(state.table, dataset.metrics, {
        ...config,
        filters: [...config.filters, ...filters],
        compare: config.compare && compare ? { ...config.compare, ...compare } : config.compare,
      });
    } catch {
      return null;
    }
  }, [state, dataset.metrics, config, filters, compare]);

  if (state.status === "error") {
    return <p className="flex h-full items-center justify-center text-sm text-destructive">{state.message}</p>;
  }
  if (!result) return <div className="h-full animate-pulse rounded bg-muted" />;
  return <WidgetView config={config} result={result} />;
}

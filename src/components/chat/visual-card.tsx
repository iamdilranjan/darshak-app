"use client";

import {
  BarChart3Icon,
  BarChartHorizontalIcon,
  ChartAreaIcon,
  ChartPieIcon,
  CheckIcon,
  CodeIcon,
  LineChartIcon,
  Loader2Icon,
  PinIcon,
  TableIcon,
} from "lucide-react";
import { useState } from "react";

import { WidgetView } from "@/components/dashboards/widget-view";
import { Button } from "@/components/ui/button";
import type { Visual } from "@/lib/ai/events";
import { AGG_LABELS, type WidgetConfig, type WidgetType } from "@/lib/query/engine";
import { cn } from "@/lib/utils";

const SWITCHABLE: { id: WidgetType; label: string; icon: typeof TableIcon }[] = [
  { id: "bar", label: "Bar", icon: BarChartHorizontalIcon },
  { id: "column", label: "Column", icon: BarChart3Icon },
  { id: "line", label: "Line", icon: LineChartIcon },
  { id: "area", label: "Area", icon: ChartAreaIcon },
  { id: "donut", label: "Donut", icon: ChartPieIcon },
  { id: "table", label: "Table", icon: TableIcon },
];

export function VisualCard({ visual, onPin }: { visual: Visual; onPin?: (config: WidgetConfig) => Promise<void> }) {
  const [type, setType] = useState<WidgetType>(visual.config.type);
  const [showQuery, setShowQuery] = useState(false);
  const [pin, setPin] = useState<"idle" | "busy" | "done">("idle");
  const [error, setError] = useState<string | null>(null);
  const config: WidgetConfig = { ...visual.config, type };
  const isKpi = visual.result.kind === "single";

  async function pinToReport() {
    if (!onPin) return;
    setPin("busy");
    setError(null);
    try {
      await onPin(config);
      setPin("done");
    } catch (e) {
      setPin("idle");
      setError(e instanceof Error ? e.message : "Couldn't pin this chart.");
    }
  }

  return (
    <div className="animate-fade-up overflow-hidden rounded-md border border-border bg-card shadow-card">
      <div className="flex flex-wrap items-center gap-1.5 border-b border-border px-3 py-2">
        <p className="min-w-0 flex-1 truncate text-sm font-semibold text-foreground">{visual.config.title}</p>

        {!isKpi && SWITCHABLE.some((t) => t.id === visual.config.type) && (
          <div className="flex rounded-md border border-border p-0.5">
            {SWITCHABLE.map((t) => (
              <button
                key={t.id}
                type="button"
                aria-label={`Show as ${t.label}`}
                aria-pressed={type === t.id}
                title={t.label}
                onClick={() => setType(t.id)}
                className={cn(
                  "flex size-6 items-center justify-center rounded transition-colors",
                  type === t.id ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:text-foreground",
                )}
              >
                <t.icon className="size-3.5" />
              </button>
            ))}
          </div>
        )}

        <Button
          variant="ghost"
          size="icon"
          className="size-7"
          aria-label="Show query"
          aria-pressed={showQuery}
          title="Show query"
          onClick={() => setShowQuery((s) => !s)}
        >
          <CodeIcon className="size-4" />
        </Button>

        {onPin && visual.pinnable !== false &&
          (pin === "done" ? (
            <span className="flex items-center gap-1 rounded-md bg-[#E8F9E8] px-2 py-1 text-xs font-medium text-[#157F12]">
              <CheckIcon className="size-3.5" />
              Pinned
            </span>
          ) : (
            <Button variant="outline" size="sm" className="h-7" disabled={pin === "busy"} onClick={pinToReport}>
              {pin === "busy" ? <Loader2Icon className="animate-spin" /> : <PinIcon />}
              Pin to report
            </Button>
          ))}
      </div>

      {showQuery && (
        <div className="border-b border-border bg-muted/50 px-3 py-2 font-mono text-[11px] leading-relaxed text-muted-foreground">
          {describeQuery(config)}
          <span className="ml-2 text-foreground/60">· {visual.result.rows.toLocaleString("en-IN")} rows matched</span>
        </div>
      )}

      <div className={cn("px-3 py-3", isKpi ? "h-24" : type === "table" ? "max-h-64 min-h-28" : "h-56")}>
        <WidgetView config={config} result={visual.result} />
      </div>

      {error && <p className="px-3 pb-2 text-xs text-destructive">{error}</p>}
    </div>
  );
}

// Plain-language version of the query the AI ran, so users can verify it.
export function describeQuery(config: WidgetConfig) {
  const parts = [config.measure.field ? `${AGG_LABELS[config.measure.agg]}(${config.measure.field})` : "Count(rows)"];
  if (config.groupBy) parts.push(`by ${config.groupBy.field}${config.groupBy.grain ? ` per ${config.groupBy.grain}` : ""}`);
  const ops: Record<string, string> = { eq: "=", neq: "≠", gt: ">", gte: "≥", lt: "<", lte: "≤", contains: "contains" };
  if (config.filters.length) {
    parts.push(`where ${config.filters.map((f) => `${f.field} ${ops[f.op]} "${f.value}"`).join(" and ")}`);
  }
  if (config.groupBy && config.limit && config.sort !== "label") {
    parts.push(`${config.sort === "value-asc" ? "bottom" : "top"} ${config.limit}`);
  }
  return parts.join(" ");
}

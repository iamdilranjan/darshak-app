"use client";

import {
  BarChart3Icon,
  BarChartHorizontalIcon,
  CheckIcon,
  CodeIcon,
  LayoutDashboardIcon,
  LineChartIcon,
  Loader2Icon,
  PlusIcon,
  TableIcon,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { WidgetView } from "@/components/dashboards/widget-view";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { Visual } from "@/lib/ai/events";
import { addWidgetToDashboard } from "@/lib/dashboards/add-widget";
import { AGG_LABELS, type WidgetConfig, type WidgetType } from "@/lib/query/engine";
import { cn } from "@/lib/utils";

const SWITCHABLE: { id: WidgetType; label: string; icon: typeof TableIcon }[] = [
  { id: "bar", label: "Bar", icon: BarChartHorizontalIcon },
  { id: "column", label: "Column", icon: BarChart3Icon },
  { id: "line", label: "Line", icon: LineChartIcon },
  { id: "table", label: "Table", icon: TableIcon },
];

export type DashboardOption = { id: string; name: string };

export function VisualCard({
  visual,
  orgId,
  dashboards,
}: {
  visual: Visual;
  orgId: string;
  dashboards: DashboardOption[];
}) {
  const [type, setType] = useState<WidgetType>(visual.config.type);
  const [showQuery, setShowQuery] = useState(false);
  const [pinned, setPinned] = useState<{ id: string; name: string } | null>(null);
  const [pinning, setPinning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const config: WidgetConfig = { ...visual.config, type };
  const isKpi = visual.result.kind === "single";

  async function pin(dashboard: DashboardOption) {
    setPinning(true);
    setError(null);
    try {
      await addWidgetToDashboard({ dashboardId: dashboard.id, orgId, datasetId: visual.datasetId, config });
      setPinned(dashboard);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't add to dashboard.");
    } finally {
      setPinning(false);
    }
  }

  return (
    <div className="animate-fade-up overflow-hidden rounded-md border border-border bg-card shadow-card">
      <div className="flex flex-wrap items-center gap-2 border-b border-border px-4 py-2.5">
        <p className="min-w-0 flex-1 truncate text-sm font-semibold text-foreground">{visual.config.title}</p>

        {!isKpi && (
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
                  "flex size-7 items-center justify-center rounded transition-colors",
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
          className="size-8"
          aria-label="Show query"
          aria-pressed={showQuery}
          title="Show query"
          onClick={() => setShowQuery((s) => !s)}
        >
          <CodeIcon className="size-4" />
        </Button>

        {pinned ? (
          <Link
            href={`/app/dashboards/${pinned.id}`}
            className="flex items-center gap-1 rounded-md bg-[#E8F9E8] px-2 py-1 text-xs font-medium text-[#179F14]"
          >
            <CheckIcon className="size-3.5" />
            Added to {pinned.name}
          </Link>
        ) : (
          <DropdownMenu>
            <DropdownMenuTrigger render={<Button variant="outline" size="sm" disabled={pinning} />}>
              {pinning ? <Loader2Icon className="animate-spin" /> : <PlusIcon />}
              Add to dashboard
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuGroup>
                <DropdownMenuLabel>Add to dashboard</DropdownMenuLabel>
                {dashboards.length === 0 && (
                  <DropdownMenuItem render={<Link href="/app/dashboards" />}>Create a dashboard first</DropdownMenuItem>
                )}
                {dashboards.map((d) => (
                  <DropdownMenuItem key={d.id} onClick={() => pin(d)}>
                    <LayoutDashboardIcon />
                    <span className="truncate">{d.name}</span>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuGroup>
              {dashboards.length > 0 && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem render={<Link href="/app/dashboards" />}>Manage dashboards</DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>

      {showQuery && (
        <div className="border-b border-border bg-muted/50 px-4 py-2.5 font-mono text-xs leading-relaxed text-muted-foreground">
          {describeQuery(config)}
          <span className="ml-2 text-foreground/60">· {visual.result.rows.toLocaleString("en-IN")} rows matched</span>
        </div>
      )}

      <div className={cn("px-4 py-3", isKpi ? "h-28" : type === "table" ? "max-h-72 min-h-32" : "h-64")}>
        <WidgetView config={config} result={visual.result} />
      </div>

      {error && <p className="px-4 pb-3 text-xs text-destructive">{error}</p>}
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


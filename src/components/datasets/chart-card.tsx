"use client";

import { BarChart3Icon, TableIcon } from "lucide-react";
import { useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipContentProps,
} from "recharts";

import { fmtNum, periodLabel, type ChartSpec } from "@/lib/datasets/analyze";
import { cn } from "@/lib/utils";

// One series per chart, so the title names it and no legend box is needed.
// Measures use chart-1; row-count charts (histograms) use chart-2.
const AXIS = { fontSize: 11, fill: "var(--muted-foreground)" };

export function ChartCard({ chart, className }: { chart: ChartSpec; className?: string }) {
  const [view, setView] = useState<"chart" | "table">("chart");
  const color = chart.kind === "histogram" ? "var(--chart-2)" : "var(--chart-1)";
  const period = chart.kind === "line" && chart.data[0]?.label.length === 10 ? "day" : "month";
  const label = (l: string) => (chart.kind === "line" ? periodLabel(l, period) : l);

  return (
    <section className={cn("flex flex-col rounded-md border border-border bg-card shadow-card", className)}>
      <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-3.5">
        <div className="min-w-0">
          <h3 className="truncate text-sm font-semibold text-foreground">{chart.title}</h3>
          <p className="mt-0.5 text-xs text-muted-foreground">{chart.description}</p>
        </div>
        <div className="flex shrink-0 rounded-md border border-border p-0.5">
          {(["chart", "table"] as const).map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => setView(v)}
              aria-pressed={view === v}
              aria-label={v === "chart" ? "Show chart" : "Show table"}
              className={cn(
                "flex size-7 items-center justify-center rounded transition-colors",
                view === v ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {v === "chart" ? <BarChart3Icon className="size-3.5" /> : <TableIcon className="size-3.5" />}
            </button>
          ))}
        </div>
      </div>

      {view === "table" ? (
        <div className="max-h-72 overflow-auto px-5 py-2">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-muted-foreground">
                <th className="py-2 font-medium">{chart.kind === "histogram" ? "Range" : chart.kind === "line" ? "Period" : "Group"}</th>
                <th className="py-2 text-right font-medium">{chart.valueLabel}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {chart.data.map((d) => (
                <tr key={d.label}>
                  <td className="py-1.5 text-foreground">{label(d.label)}</td>
                  <td className="py-1.5 text-right tabular-nums text-foreground">{fmtNum(d.value)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="h-64 px-2 pt-4 pb-2" role="img" aria-label={`${chart.title}. Switch to table view for values.`}>
          <ResponsiveContainer width="100%" height="100%">
            {chart.kind === "line" ? (
              <LineChart data={chart.data} margin={{ top: 8, right: 16, bottom: 0, left: 0 }}>
                <CartesianGrid vertical={false} stroke="var(--border)" />
                <XAxis dataKey="label" tickFormatter={label} tick={AXIS} axisLine={false} tickLine={false} minTickGap={16} />
                <YAxis tickFormatter={fmtNum} tick={AXIS} axisLine={false} tickLine={false} width={48} />
                <Tooltip
                  cursor={{ stroke: "var(--muted-foreground)", strokeDasharray: "3 3" }}
                  content={(p) => <ChartTooltip {...p} format={label} valueLabel={chart.valueLabel} color={color} />}
                />
                <Line
                  type="monotone"
                  dataKey="value"
                  stroke={color}
                  strokeWidth={2}
                  dot={chart.data.length <= 24 ? { r: 3, fill: color, stroke: "var(--card)", strokeWidth: 2 } : false}
                  activeDot={{ r: 5, fill: color, stroke: "var(--card)", strokeWidth: 2 }}
                />
              </LineChart>
            ) : chart.kind === "bar" ? (
              <BarChart data={chart.data} layout="vertical" margin={{ top: 0, right: 24, bottom: 0, left: 0 }} barCategoryGap={6}>
                <CartesianGrid horizontal={false} stroke="var(--border)" />
                <XAxis type="number" tickFormatter={fmtNum} tick={AXIS} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="label" tick={AXIS} axisLine={false} tickLine={false} width={96} interval={0} />
                <Tooltip
                  cursor={{ fill: "var(--muted)" }}
                  content={(p) => <ChartTooltip {...p} format={label} valueLabel={chart.valueLabel} color={color} />}
                />
                <Bar dataKey="value" fill={color} radius={[0, 4, 4, 0]} maxBarSize={22} />
              </BarChart>
            ) : (
              <BarChart data={chart.data} margin={{ top: 8, right: 16, bottom: 0, left: 0 }} barCategoryGap={2}>
                <CartesianGrid vertical={false} stroke="var(--border)" />
                <XAxis dataKey="label" tick={AXIS} axisLine={false} tickLine={false} interval="preserveStartEnd" minTickGap={24} />
                <YAxis tick={AXIS} axisLine={false} tickLine={false} width={40} allowDecimals={false} />
                <Tooltip
                  cursor={{ fill: "var(--muted)" }}
                  content={(p) => <ChartTooltip {...p} format={label} valueLabel={chart.valueLabel} color={color} />}
                />
                <Bar dataKey="value" fill={color} radius={[4, 4, 0, 0]} />
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}

function ChartTooltip({
  active,
  payload,
  label,
  format,
  valueLabel,
  color,
}: TooltipContentProps & { format: (l: string) => string; valueLabel: string; color: string }) {
  if (!active || !payload?.length) return null;
  const value = Number(payload[0].value);
  return (
    <div className="rounded-md border border-border bg-popover px-3 py-2 text-xs shadow-card-lg">
      <p className="font-medium text-foreground">{format(String(label))}</p>
      <p className="mt-1 flex items-center gap-2 text-muted-foreground">
        <span className="size-2 rounded-sm" style={{ background: color }} />
        {valueLabel}
        <span className="ml-auto pl-3 font-medium tabular-nums text-foreground">{fmtNum(value)}</span>
      </p>
    </div>
  );
}

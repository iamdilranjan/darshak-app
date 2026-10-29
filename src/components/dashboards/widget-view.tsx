"use client";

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

import { fmtNum } from "@/lib/datasets/analyze";
import { AGG_LABELS, bucketLabel, type QueryResult, type ValueFormat, type WidgetConfig } from "@/lib/query/engine";

export const PALETTE = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"];

export function formatValue(v: number | null, format: ValueFormat) {
  if (v === null || !Number.isFinite(v)) return "—";
  if (format === "currency") return `₹${fmtNum(v)}`;
  if (format === "percent") return `${v.toLocaleString("en-IN", { maximumFractionDigits: 1 })}%`;
  return fmtNum(v);
}

export function measureLabel(config: WidgetConfig) {
  if (!config.measure.field) return "Rows";
  return `${AGG_LABELS[config.measure.agg]} of ${config.measure.field}`;
}

const AXIS = { fontSize: 11, fill: "var(--muted-foreground)" };

export function WidgetView({ config, result }: { config: WidgetConfig; result: QueryResult }) {
  const color = PALETTE[(config.color - 1) % PALETTE.length];
  const fmt = (v: number) => formatValue(v, config.format);

  if (result.kind === "single") {
    return (
      <div className="flex h-full flex-col justify-center gap-1 px-1">
        <p className="text-3xl font-bold tracking-tight text-foreground tabular-nums">
          {formatValue(result.value, config.format)}
        </p>
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <span className="size-2 rounded-sm" style={{ background: color }} />
          {measureLabel(config)} · {result.rows.toLocaleString("en-IN")} rows
        </p>
      </div>
    );
  }

  const data = result.points.map((p) => ({ ...p, name: bucketLabel(p.label) }));
  if (!data.length) {
    return <p className="flex h-full items-center justify-center text-sm text-muted-foreground">No data for these settings.</p>;
  }

  const tooltip = (p: TooltipContentProps) => <ChartTooltip {...p} color={color} label2={measureLabel(config)} fmt={fmt} />;

  if (config.type === "table") {
    return (
      <div className="h-full overflow-auto">
        <table className="w-full text-sm">
          <thead className="sticky top-0 bg-card">
            <tr className="text-left text-xs text-muted-foreground">
              <th className="py-1.5 font-medium">{config.groupBy?.field}</th>
              <th className="py-1.5 text-right font-medium">{measureLabel(config)}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {data.map((d) => (
              <tr key={d.label}>
                <td className="py-1.5 text-foreground">{d.name}</td>
                <td className="py-1.5 text-right tabular-nums text-foreground">{fmt(d.value)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  // key: remount on type change so Recharts doesn't morph bars into columns mid-animation
  return (
    <ResponsiveContainer key={config.type} width="100%" height="100%">
      {config.type === "line" ? (
        <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--border)" />
          <XAxis dataKey="name" tick={AXIS} axisLine={false} tickLine={false} minTickGap={16} />
          <YAxis tickFormatter={fmt} tick={AXIS} axisLine={false} tickLine={false} width={52} />
          <Tooltip cursor={{ stroke: "var(--muted-foreground)", strokeDasharray: "3 3" }} content={tooltip} />
          <Line
            type="monotone"
            dataKey="value"
            stroke={color}
            strokeWidth={2}
            dot={data.length <= 24 ? { r: 3, fill: color, stroke: "var(--card)", strokeWidth: 2 } : false}
            activeDot={{ r: 5, fill: color, stroke: "var(--card)", strokeWidth: 2 }}
          />
        </LineChart>
      ) : config.type === "column" ? (
        <BarChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: 0 }} barCategoryGap={4}>
          <CartesianGrid vertical={false} stroke="var(--border)" />
          <XAxis dataKey="name" tick={AXIS} axisLine={false} tickLine={false} interval="preserveStartEnd" minTickGap={12} />
          <YAxis tickFormatter={fmt} tick={AXIS} axisLine={false} tickLine={false} width={52} />
          <Tooltip cursor={{ fill: "var(--muted)" }} content={tooltip} />
          <Bar dataKey="value" fill={color} radius={[4, 4, 0, 0]} maxBarSize={40} />
        </BarChart>
      ) : (
        <BarChart data={data} layout="vertical" margin={{ top: 0, right: 16, bottom: 0, left: 0 }} barCategoryGap={4}>
          <CartesianGrid horizontal={false} stroke="var(--border)" />
          <XAxis type="number" tickFormatter={fmt} tick={AXIS} axisLine={false} tickLine={false} />
          <YAxis type="category" dataKey="name" tick={AXIS} axisLine={false} tickLine={false} width={96} interval={0} />
          <Tooltip cursor={{ fill: "var(--muted)" }} content={tooltip} />
          <Bar dataKey="value" fill={color} radius={[0, 4, 4, 0]} maxBarSize={22} />
        </BarChart>
      )}
    </ResponsiveContainer>
  );
}

function ChartTooltip({
  active,
  payload,
  label,
  color,
  label2,
  fmt,
}: TooltipContentProps & { color: string; label2: string; fmt: (v: number) => string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-md border border-border bg-popover px-3 py-2 text-xs shadow-card-lg">
      <p className="font-medium text-foreground">{String(label)}</p>
      <p className="mt-1 flex items-center gap-2 text-muted-foreground">
        <span className="size-2 rounded-sm" style={{ background: color }} />
        {label2}
        <span className="ml-auto pl-3 font-medium tabular-nums text-foreground">{fmt(Number(payload[0].value))}</span>
      </p>
    </div>
  );
}

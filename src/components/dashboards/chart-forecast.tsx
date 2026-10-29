"use client";

// Line/area chart with a projected tail: solid history, dashed forecast and a
// shaded 80% range. One measure, one axis.

import { Area, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis, type TooltipContentProps } from "recharts";

import { bucketLabel } from "@/lib/query/engine";
import type { ForecastPoint } from "@/lib/query/forecast";

const AXIS = { fontSize: 11, fill: "var(--muted-foreground)" };

type Row = { name: string; value?: number; f?: number; band?: [number, number]; low?: number; high?: number };

export function ForecastChart({
  points,
  forecast,
  area,
  color,
  fmt,
  measure,
}: {
  points: { label: string; value: number }[];
  forecast: ForecastPoint[];
  area: boolean;
  color: string;
  fmt: (v: number) => string;
  measure: string;
}) {
  const last = points[points.length - 1];
  const data: Row[] = [
    ...points.map((p, i) => ({
      name: bucketLabel(p.label),
      value: p.value,
      // The last actual point also starts the forecast so the lines connect.
      ...(i === points.length - 1 ? { f: p.value, band: [p.value, p.value] as [number, number] } : {}),
    })),
    ...forecast.map((p) => ({ name: bucketLabel(p.label), f: p.value, band: [p.low, p.high] as [number, number], low: p.low, high: p.high })),
  ];

  return (
    <div className="flex h-full flex-col">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pb-1 text-[11px] text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span className="h-0.5 w-4 rounded" style={{ background: color }} /> Actual
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-4 border-t-2 border-dashed" style={{ borderColor: color }} /> Forecast
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-4 rounded-sm" style={{ background: color, opacity: 0.15 }} /> Likely range (80%)
        </span>
        <span className="ml-auto">Trend-based estimate · after {bucketLabel(last.label)}</span>
      </div>
      <div className="min-h-0 flex-1">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis dataKey="name" tick={AXIS} axisLine={false} tickLine={false} minTickGap={16} />
            <YAxis tickFormatter={fmt} tick={AXIS} axisLine={false} tickLine={false} width={52} />
            <Tooltip cursor={{ stroke: "var(--muted-foreground)", strokeDasharray: "3 3" }} content={(p) => <ForecastTip {...p} fmt={fmt} measure={measure} color={color} />} />
            <Area dataKey="band" stroke="none" fill={color} fillOpacity={0.12} isAnimationActive={false} />
            {area ? (
              <Area type="monotone" dataKey="value" stroke={color} strokeWidth={2} fill={color} fillOpacity={0.1} />
            ) : (
              <Line
                type="monotone"
                dataKey="value"
                stroke={color}
                strokeWidth={2}
                dot={points.length <= 24 ? { r: 3, fill: color, stroke: "var(--card)", strokeWidth: 2 } : false}
              />
            )}
            <Line
              type="monotone"
              dataKey="f"
              stroke={color}
              strokeWidth={2}
              strokeDasharray="5 4"
              dot={{ r: 3, fill: "var(--card)", stroke: color, strokeWidth: 2 }}
              connectNulls
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function ForecastTip({ active, payload, label, fmt, measure, color }: TooltipContentProps & { fmt: (v: number) => string; measure: string; color: string }) {
  if (!active || !payload?.length) return null;
  const row = payload[0].payload as Row;
  const isForecast = row.value === undefined;
  return (
    <div className="rounded-md border border-border bg-popover px-3 py-2 text-xs shadow-card-lg">
      <p className="font-medium text-foreground">
        {String(label)}
        {isForecast && <span className="ml-1.5 rounded bg-muted px-1 py-0.5 text-[10px] font-normal text-muted-foreground">Forecast</span>}
      </p>
      <p className="mt-1 flex items-center gap-2 text-muted-foreground">
        <span className="size-2 rounded-sm" style={{ background: color }} />
        {measure}
        <span className="ml-auto pl-3 font-medium tabular-nums text-foreground">{fmt(isForecast ? row.f! : row.value!)}</span>
      </p>
      {isForecast && row.low !== undefined && (
        <p className="mt-0.5 text-muted-foreground">
          Likely {fmt(row.low)} – {fmt(row.high!)}
        </p>
      )}
    </div>
  );
}

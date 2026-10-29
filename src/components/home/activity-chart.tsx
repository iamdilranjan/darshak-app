"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, type TooltipContentProps } from "recharts";

import type { DayCount } from "@/lib/workspace";

const dayLabel = (iso: string) => new Date(`${iso}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short" });

// One measure per chart (14 daily columns). Two measures of different scale get two charts.
export function ActivityChart({ data, label, color }: { data: DayCount[]; label: string; color: string }) {
  const total = data.reduce((s, d) => s + d.count, 0);
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between">
        <p className="text-sm font-medium text-foreground">{label}</p>
        <p className="text-xs text-muted-foreground">
          <span className="font-semibold text-foreground tabular-nums">{total.toLocaleString("en-IN")}</span> in 14 days
        </p>
      </div>
      <div className="h-36" role="img" aria-label={`${label}: ${total} in the last 14 days`}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 4, right: 0, bottom: 0, left: -28 }} barCategoryGap={3}>
            <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 3" />
            <XAxis
              dataKey="day"
              tickFormatter={dayLabel}
              tick={{ fontSize: 10, fill: "var(--muted-foreground)" }}
              tickLine={false}
              axisLine={false}
              interval="preserveStartEnd"
              minTickGap={24}
            />
            <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: "var(--muted-foreground)" }} tickLine={false} axisLine={false} />
            <Tooltip cursor={{ fill: "var(--muted)" }} content={(p) => <Tip active={p.active} payload={p.payload} measure={label} />} />
            <Bar dataKey="count" fill={color} radius={[4, 4, 0, 0]} maxBarSize={22} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function Tip({ active, payload, measure }: Pick<TooltipContentProps<number, string>, "active" | "payload"> & { measure: string }) {
  const row = payload?.[0]?.payload as DayCount | undefined;
  if (!active || !row) return null;
  return (
    <div className="rounded-md border border-border bg-card px-2.5 py-1.5 text-xs shadow-card-lg">
      <p className="text-muted-foreground">{dayLabel(row.day)}</p>
      <p className="font-semibold text-foreground">
        {row.count.toLocaleString("en-IN")} {measure.toLowerCase()}
      </p>
    </div>
  );
}

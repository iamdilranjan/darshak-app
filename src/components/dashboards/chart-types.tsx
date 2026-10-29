"use client";

// The less common chart types. Every one shows a single measure, so the title
// names it; values stay in text colors and colored marks carry identity.

import { useId } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  Treemap,
  XAxis,
  YAxis,
  type TooltipContentProps,
} from "recharts";

import { paretoPoints, waterfallSteps, type WidgetType } from "@/lib/query/engine";
import { IndiaMap } from "@/components/dashboards/india-map";

export type Point = { label: string; name: string; value: number };

type Props = {
  type: WidgetType;
  data: Point[];
  color: string;
  fmt: (v: number) => string;
  measure: string;
  overTime: boolean;
};

const AXIS = { fontSize: 11, fill: "var(--muted-foreground)" };
// Validated palette order for part-to-whole charts; "Other" is always neutral gray.
const SLICE_COLORS = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"];
const OTHER = "#B5B5B5";
const UP = "#179F14";
const DOWN = "#D81A1A";

export const EXTRA_TYPES: WidgetType[] = ["area", "donut", "treemap", "funnel", "pareto", "lollipop", "waterfall", "histogram", "map"];

export function ExtraChart({ type, data, color, fmt, measure, overTime }: Props) {
  // SVG ids can't contain "var(--…)", so the area gradient gets a generated one.
  const gradientId = `area-${useId().replace(/:/g, "")}`;
  const tip = (p: TooltipContentProps) => <Tip {...p} color={color} measure={measure} fmt={fmt} />;

  switch (type) {
    case "area":
      return (
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={color} stopOpacity={0.28} />
                <stop offset="100%" stopColor={color} stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis dataKey="name" tick={AXIS} axisLine={false} tickLine={false} minTickGap={16} />
            <YAxis tickFormatter={fmt} tick={AXIS} axisLine={false} tickLine={false} width={52} />
            <Tooltip cursor={{ stroke: "var(--muted-foreground)", strokeDasharray: "3 3" }} content={tip} />
            <Area type="monotone" dataKey="value" stroke={color} strokeWidth={2} fill={`url(#${gradientId})`} />
          </AreaChart>
        </ResponsiveContainer>
      );

    case "donut":
      return <Donut data={data} fmt={fmt} measure={measure} />;

    case "map":
      return <IndiaMap data={data} color={color} fmt={fmt} measure={measure} />;

    case "treemap":
      return (
        <ResponsiveContainer width="100%" height="100%">
          <Treemap
            data={data.filter((d) => d.value > 0).map((d) => ({ name: d.name, value: d.value }))}
            dataKey="value"
            isAnimationActive={false}
            content={<TreemapCell color={color} fmt={fmt} />}
          >
            <Tooltip content={tip} />
          </Treemap>
        </ResponsiveContainer>
      );

    case "funnel":
      return <Funnel data={data} color={color} fmt={fmt} />;

    case "pareto": {
      const points = paretoPoints(data).map((p) => ({ ...p, cum: `${Math.round(p.cumulative * 100)}%` }));
      const reach = points.findIndex((p) => p.cumulative >= 0.8) + 1;
      return (
        <div className="flex h-full flex-col">
          <p className="pb-1 text-xs text-muted-foreground">
            Top {reach} of {points.length} make up 80% of the total. Labels show the running share.
          </p>
          <div className="min-h-0 flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={points} margin={{ top: 16, right: 12, bottom: 0, left: 0 }} barCategoryGap={4}>
                <CartesianGrid vertical={false} stroke="var(--border)" />
                <XAxis dataKey="name" tick={AXIS} axisLine={false} tickLine={false} interval="preserveStartEnd" minTickGap={8} />
                <YAxis tickFormatter={fmt} tick={AXIS} axisLine={false} tickLine={false} width={52} />
                <Tooltip cursor={{ fill: "var(--muted)" }} content={tip} />
                <Bar dataKey="value" radius={[4, 4, 0, 0]} maxBarSize={40}>
                  {points.map((p, i) => (
                    <Cell key={p.label} fill={color} fillOpacity={i < reach ? 1 : 0.35} />
                  ))}
                  <LabelList dataKey="cum" position="top" fontSize={10} fill="var(--muted-foreground)" />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      );
    }

    case "lollipop":
      return (
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout="vertical" margin={{ top: 0, right: 24, bottom: 0, left: 0 }}>
            <CartesianGrid horizontal={false} stroke="var(--border)" />
            <XAxis type="number" tickFormatter={fmt} tick={AXIS} axisLine={false} tickLine={false} />
            <YAxis type="category" dataKey="name" tick={AXIS} axisLine={false} tickLine={false} width={96} interval={0} />
            <Tooltip cursor={{ fill: "var(--muted)" }} content={tip} />
            <Bar dataKey="value" shape={<Lollipop color={color} />} />
          </BarChart>
        </ResponsiveContainer>
      );

    case "waterfall": {
      const steps = waterfallSteps(data.map((d) => ({ label: d.name, value: d.value })), overTime).map((s) => ({
        ...s,
        name: s.label,
        base: Math.min(s.start, s.end),
        size: Math.abs(s.end - s.start),
        value: s.kind === "total" ? s.end : s.delta,
      }));
      return (
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={steps} margin={{ top: 8, right: 12, bottom: 0, left: 0 }} barCategoryGap={6}>
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis dataKey="name" tick={AXIS} axisLine={false} tickLine={false} interval="preserveStartEnd" minTickGap={8} />
            <YAxis tickFormatter={fmt} tick={AXIS} axisLine={false} tickLine={false} width={52} />
            <Tooltip
              cursor={{ fill: "var(--muted)" }}
              content={(p) => <WaterfallTip {...p} fmt={fmt} measure={measure} />}
            />
            <Bar dataKey="base" stackId="w" fill="transparent" isAnimationActive={false} />
            <Bar dataKey="size" stackId="w" radius={[3, 3, 3, 3]} maxBarSize={40}>
              {steps.map((s) => (
                <Cell key={s.label} fill={s.kind === "total" ? color : s.kind === "up" ? UP : DOWN} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      );
    }

    case "histogram":
      return (
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: 0 }} barCategoryGap={1}>
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis dataKey="name" tick={AXIS} axisLine={false} tickLine={false} interval="preserveStartEnd" minTickGap={8} />
            <YAxis tickFormatter={fmt} tick={AXIS} axisLine={false} tickLine={false} width={44} allowDecimals={false} />
            <Tooltip cursor={{ fill: "var(--muted)" }} content={tip} />
            <Bar dataKey="value" fill={color} radius={[2, 2, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      );

    default:
      return null;
  }
}

function Donut({ data, fmt, measure }: { data: Point[]; fmt: (v: number) => string; measure: string }) {
  // Five slices at most; the rest fold into a neutral "Other".
  const positive = data.filter((d) => d.value > 0).sort((a, b) => b.value - a.value);
  const head = positive.slice(0, 5);
  const rest = positive.slice(5).reduce((s, d) => s + d.value, 0);
  const slices = [
    ...head.map((d, i) => ({ name: d.name, value: d.value, color: SLICE_COLORS[i] })),
    ...(rest > 0 ? [{ name: "Other", value: rest, color: OTHER }] : []),
  ];
  const total = slices.reduce((s, d) => s + d.value, 0) || 1;

  return (
    <div className="flex h-full items-center gap-4">
      <div className="relative h-full min-h-0 min-w-0 flex-1">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={slices} dataKey="value" nameKey="name" innerRadius="62%" outerRadius="92%" paddingAngle={1} stroke="var(--card)" strokeWidth={2}>
              {slices.map((s) => (
                <Cell key={s.name} fill={s.color} />
              ))}
            </Pie>
            <Tooltip content={(p) => <Tip {...p} color={String(p.payload?.[0]?.payload?.color ?? OTHER)} measure={measure} fmt={fmt} />} />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-sm font-bold text-foreground tabular-nums">{fmt(total)}</span>
          <span className="text-[10px] text-muted-foreground">Total</span>
        </div>
      </div>
      <ul className="flex max-w-[48%] min-w-0 flex-col gap-1.5 text-xs">
        {slices.map((s) => (
          <li key={s.name} className="flex items-center gap-2">
            <span className="size-2.5 shrink-0 rounded-sm" style={{ background: s.color }} />
            <span className="min-w-0 flex-1 truncate text-foreground">{s.name}</span>
            <span className="text-muted-foreground tabular-nums">{Math.round((s.value / total) * 100)}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Funnel({ data, color, fmt }: { data: Point[]; color: string; fmt: (v: number) => string }) {
  const steps = [...data].sort((a, b) => b.value - a.value);
  const max = steps[0]?.value || 1;
  return (
    <div className="flex h-full flex-col justify-center gap-1.5 overflow-y-auto">
      {steps.map((s, i) => (
        <div key={s.label} className="grid grid-cols-[96px_1fr_auto] items-center gap-2 text-xs">
          <span className="truncate text-muted-foreground" title={s.name}>
            {s.name}
          </span>
          <div className="flex justify-center">
            <div
              className="h-6 rounded-sm"
              style={{ width: `${Math.max(4, (s.value / max) * 100)}%`, background: color, opacity: 1 - (i / Math.max(steps.length, 1)) * 0.55 }}
            />
          </div>
          <span className="w-20 text-right text-foreground tabular-nums">
            {fmt(s.value)}
            {i > 0 && <span className="ml-1 text-muted-foreground">{Math.round((s.value / max) * 100)}%</span>}
          </span>
        </div>
      ))}
    </div>
  );
}

type ShapeProps = { x?: number; y?: number; width?: number; height?: number };

function Lollipop({ color, x = 0, y = 0, width = 0, height = 0 }: ShapeProps & { color: string }) {
  const cy = y + height / 2;
  return (
    <g>
      <line x1={x} x2={x + width} y1={cy} y2={cy} stroke={color} strokeWidth={2} />
      <circle cx={x + width} cy={cy} r={5} fill={color} stroke="var(--card)" strokeWidth={2} />
    </g>
  );
}

type TreemapCellProps = { x?: number; y?: number; width?: number; height?: number; index?: number; name?: string; value?: number };

function TreemapCell({ x = 0, y = 0, width = 0, height = 0, index = 0, name, value, color, fmt }: TreemapCellProps & { color: string; fmt: (v: number) => string }) {
  const showLabel = width > 64 && height > 34;
  return (
    <g>
      <rect x={x} y={y} width={width} height={height} fill={color} fillOpacity={Math.max(0.35, 1 - index * 0.08)} stroke="var(--card)" strokeWidth={2} rx={4} />
      {showLabel && (
        <>
          <text x={x + 8} y={y + 18} fill="#fff" fontSize={12} fontWeight={600}>
            {String(name).slice(0, Math.floor(width / 7))}
          </text>
          <text x={x + 8} y={y + 33} fill="#fff" fontSize={11} opacity={0.9}>
            {value !== undefined ? fmt(value) : ""}
          </text>
        </>
      )}
    </g>
  );
}

function Tip({ active, payload, label, color, measure, fmt }: TooltipContentProps & { color: string; measure: string; fmt: (v: number) => string }) {
  if (!active || !payload?.length) return null;
  const item = payload[0];
  const name = label ?? item.payload?.name ?? item.name;
  return (
    <div className="rounded-md border border-border bg-popover px-3 py-2 text-xs shadow-card-lg">
      <p className="font-medium text-foreground">{String(name)}</p>
      <p className="mt-1 flex items-center gap-2 text-muted-foreground">
        <span className="size-2 rounded-sm" style={{ background: color }} />
        {measure}
        <span className="ml-auto pl-3 font-medium tabular-nums text-foreground">{fmt(Number(item.value))}</span>
      </p>
    </div>
  );
}

function WaterfallTip({ active, payload, fmt, measure }: TooltipContentProps & { fmt: (v: number) => string; measure: string }) {
  if (!active || !payload?.length) return null;
  const s = payload[0].payload as { name: string; kind: string; delta: number; end: number };
  return (
    <div className="rounded-md border border-border bg-popover px-3 py-2 text-xs shadow-card-lg">
      <p className="font-medium text-foreground">{s.name}</p>
      <p className="mt-1 text-muted-foreground">
        {s.kind === "total" ? measure : "Change"}:{" "}
        <span className="font-medium text-foreground tabular-nums">
          {s.kind === "total" ? fmt(s.end) : `${s.delta >= 0 ? "+" : "−"}${fmt(Math.abs(s.delta))}`}
        </span>
      </p>
    </div>
  );
}

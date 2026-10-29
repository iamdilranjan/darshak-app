"use client";

// Charts with a second dimension or a second measure. Series colors follow the
// validated palette order (never cycled); "Other" is always neutral gray.

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
  type TooltipContentProps,
} from "recharts";

import { fmtNum } from "@/lib/datasets/analyze";
import { bucketLabel, type QueryResult, type WidgetType } from "@/lib/query/engine";

const AXIS = { fontSize: 11, fill: "var(--muted-foreground)" };
const SERIES = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"];
const OTHER = "#B5B5B5";
const seriesColor = (label: string, i: number) => (label === "Other" ? OTHER : SERIES[i % SERIES.length]);

type Fmt = (v: number) => string;

export function MatrixChart({ type, result, fmt, color }: { type: WidgetType; result: Extract<QueryResult, { kind: "matrix" }>; fmt: Fmt; color: string }) {
  if (!result.rowLabels.length) return <Empty />;
  if (type === "heatmap") return <Heatmap result={result} fmt={fmt} color={color} />;

  const keys = result.colLabels.map((_, i) => `s${i}`);
  const data = result.rowLabels.map((label, r) => ({
    name: bucketLabel(label),
    ...Object.fromEntries(keys.map((k, c) => [k, result.cells[r][c] ?? 0])),
  }));
  const stacked = type === "stacked";

  return (
    <div className="flex h-full flex-col gap-1.5">
      <Legend labels={result.colLabels} />
      <div className="min-h-0 flex-1">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 4, right: 12, bottom: 0, left: 0 }} barCategoryGap={stacked ? 6 : 10} barGap={2}>
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis dataKey="name" tick={AXIS} axisLine={false} tickLine={false} interval="preserveStartEnd" minTickGap={8} />
            <YAxis tickFormatter={fmt} tick={AXIS} axisLine={false} tickLine={false} width={52} />
            <Tooltip cursor={{ fill: "var(--muted)" }} content={(p) => <MatrixTip {...p} labels={result.colLabels} fmt={fmt} />} />
            {keys.map((k, i) => (
              <Bar
                key={k}
                dataKey={k}
                stackId={stacked ? "s" : undefined}
                fill={seriesColor(result.colLabels[i], i)}
                // 2px surface gap between stacked segments; rounded ends only on the top segment.
                stroke={stacked ? "var(--card)" : undefined}
                strokeWidth={stacked ? 1 : 0}
                radius={stacked ? (i === keys.length - 1 ? [4, 4, 0, 0] : 0) : [3, 3, 0, 0]}
                maxBarSize={stacked ? 44 : 18}
              />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function Heatmap({ result, fmt, color }: { result: Extract<QueryResult, { kind: "matrix" }>; fmt: Fmt; color: string }) {
  const values = result.cells.flat().filter((v): v is number => v !== null);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  // Sequential: one hue, light → dark by value.
  const shade = (v: number) => 0.12 + ((v - min) / span) * 0.88;

  return (
    <div className="flex h-full flex-col gap-2">
      <div className="min-h-0 flex-1 overflow-auto">
        <table className="w-full border-separate border-spacing-0.5 text-[11px]">
          <thead>
            <tr>
              <th />
              {result.colLabels.map((c) => (
                <th key={c} className="truncate px-0.5 pb-1 font-normal text-muted-foreground" title={bucketLabel(c)}>
                  {bucketLabel(c)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {result.rowLabels.map((r, ri) => (
              <tr key={r}>
                <th className="max-w-24 truncate pr-2 text-right font-normal text-muted-foreground" title={bucketLabel(r)}>
                  {bucketLabel(r)}
                </th>
                {result.cells[ri].map((v, ci) => (
                  <td
                    key={ci}
                    title={`${bucketLabel(r)} · ${bucketLabel(result.colLabels[ci])}: ${v === null ? "no data" : fmt(v)}`}
                    className="h-7 min-w-8 rounded-sm text-center tabular-nums"
                    style={
                      v === null
                        ? { background: "var(--muted)" }
                        : { background: `color-mix(in oklch, ${color} ${Math.round(shade(v) * 100)}%, var(--card))`, color: shade(v) > 0.55 ? "#fff" : "var(--foreground)" }
                    }
                  >
                    {v === null ? "" : compact(v)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
        <span>{fmt(min)}</span>
        <span className="h-2 flex-1 rounded-full" style={{ background: `linear-gradient(to right, color-mix(in oklch, ${color} 12%, var(--card)), ${color})` }} />
        <span>{fmt(max)}</span>
      </div>
    </div>
  );
}

export function PointsChart({
  type,
  result,
  xLabel,
  yLabel,
  fmtX,
  fmtY,
  color,
}: {
  type: WidgetType;
  result: Extract<QueryResult, { kind: "points" }>;
  xLabel: string;
  yLabel: string;
  fmtX: Fmt;
  fmtY: Fmt;
  color: string;
}) {
  if (!result.points.length) return <Empty />;
  const bubble = type === "bubble";
  return (
    <div className="flex h-full flex-col">
      {result.sampled && (
        <p className="pb-1 text-[11px] text-muted-foreground">Showing an even sample of {result.points.length.toLocaleString("en-IN")} rows.</p>
      )}
      <div className="min-h-0 flex-1">
        <ResponsiveContainer width="100%" height="100%">
          <ScatterChart margin={{ top: 8, right: 16, bottom: 16, left: 4 }}>
            <CartesianGrid stroke="var(--border)" />
            <XAxis
              type="number"
              dataKey="x"
              name={xLabel}
              tickFormatter={fmtX}
              tick={AXIS}
              axisLine={false}
              tickLine={false}
              label={{ value: xLabel, position: "insideBottom", offset: -8, fontSize: 11, fill: "var(--muted-foreground)" }}
            />
            <YAxis type="number" dataKey="y" name={yLabel} tickFormatter={fmtY} tick={AXIS} axisLine={false} tickLine={false} width={52} />
            {bubble && <ZAxis type="number" dataKey="size" range={[60, 900]} />}
            <Tooltip cursor={{ strokeDasharray: "3 3" }} content={(p) => <PointTip {...p} xLabel={xLabel} yLabel={yLabel} fmtX={fmtX} fmtY={fmtY} />} />
            <Scatter
              data={result.points}
              fill={color}
              fillOpacity={bubble ? 0.55 : 0.6}
              stroke={bubble ? color : "var(--card)"}
              strokeWidth={bubble ? 1.5 : 1}
            />
          </ScatterChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export function BoxChart({ result, fmt, color }: { result: Extract<QueryResult, { kind: "boxes" }>; fmt: Fmt; color: string }) {
  if (!result.boxes.length) return <Empty />;
  const lo = Math.min(...result.boxes.map((b) => b.min));
  const hi = Math.max(...result.boxes.map((b) => b.max));
  const span = hi - lo || 1;
  const pct = (v: number) => `${((v - lo) / span) * 100}%`;

  return (
    <div className="flex h-full flex-col gap-1.5 overflow-x-hidden overflow-y-auto">
      {result.boxes.map((b) => (
        <div
          key={b.label}
          className="grid grid-cols-[96px_1fr] items-center gap-2 text-[11px]"
          title={`${bucketLabel(b.label)}: median ${fmt(b.median)}, middle half ${fmt(b.q1)}–${fmt(b.q3)}, range ${fmt(b.min)}–${fmt(b.max)}${b.outliers ? `, ${b.outliers} outliers` : ""} (${b.n} rows)`}
        >
          <span className="truncate text-right text-muted-foreground">{bucketLabel(b.label)}</span>
          <div className="relative h-6">
            <div className="absolute top-1/2 h-px -translate-y-1/2 bg-muted-foreground/60" style={{ left: pct(b.min), right: `calc(100% - ${pct(b.max)})` }} />
            <div className="absolute top-1 bottom-1 w-px bg-muted-foreground/60" style={{ left: pct(b.min) }} />
            <div className="absolute top-1 bottom-1 w-px bg-muted-foreground/60" style={{ left: pct(b.max) }} />
            <div
              className="absolute top-0.5 bottom-0.5 rounded-sm border"
              style={{ left: pct(b.q1), width: `calc(${pct(b.q3)} - ${pct(b.q1)})`, background: `color-mix(in oklch, ${color} 22%, var(--card))`, borderColor: color }}
            />
            <div className="absolute top-0 bottom-0 w-0.5" style={{ left: pct(b.median), background: color }} />
          </div>
        </div>
      ))}
      <div className="grid grid-cols-[96px_1fr] gap-2 text-[10px] text-muted-foreground">
        <span />
        <div className="flex justify-between">
          <span>{fmt(lo)}</span>
          <span>Box = middle half · line = median</span>
          <span>{fmt(hi)}</span>
        </div>
      </div>
    </div>
  );
}

function Legend({ labels }: { labels: string[] }) {
  return (
    <ul className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-foreground">
      {labels.map((l, i) => (
        <li key={l} className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm" style={{ background: seriesColor(l, i) }} />
          {bucketLabel(l)}
        </li>
      ))}
    </ul>
  );
}

function MatrixTip({ active, payload, label, labels, fmt }: TooltipContentProps & { labels: string[]; fmt: Fmt }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-md border border-border bg-popover px-3 py-2 text-xs shadow-card-lg">
      <p className="font-medium text-foreground">{String(label)}</p>
      {payload.map((item) => {
        const i = Number(String(item.dataKey).slice(1));
        return (
          <p key={String(item.dataKey)} className="mt-1 flex items-center gap-2 text-muted-foreground">
            <span className="size-2 rounded-sm" style={{ background: seriesColor(labels[i], i) }} />
            {bucketLabel(labels[i])}
            <span className="ml-auto pl-3 font-medium tabular-nums text-foreground">{fmt(Number(item.value))}</span>
          </p>
        );
      })}
    </div>
  );
}

function PointTip({
  active,
  payload,
  xLabel,
  yLabel,
  fmtX,
  fmtY,
}: TooltipContentProps & { xLabel: string; yLabel: string; fmtX: Fmt; fmtY: Fmt }) {
  if (!active || !payload?.length) return null;
  const p = payload[0].payload as { x: number; y: number; size?: number; label?: string };
  return (
    <div className="rounded-md border border-border bg-popover px-3 py-2 text-xs shadow-card-lg">
      {p.label && <p className="font-medium text-foreground">{bucketLabel(p.label)}</p>}
      <p className="mt-1 text-muted-foreground">
        {xLabel}: <span className="font-medium text-foreground tabular-nums">{fmtX(p.x)}</span>
      </p>
      <p className="text-muted-foreground">
        {yLabel}: <span className="font-medium text-foreground tabular-nums">{fmtY(p.y)}</span>
      </p>
      {p.size !== undefined && <p className="text-muted-foreground">{p.size.toLocaleString("en-IN")} rows</p>}
    </div>
  );
}

// Short labels that fit in heatmap cells: 950, 9.5K, 1.2L, 3.4Cr.
function compact(v: number) {
  const a = Math.abs(v);
  if (a >= 1e7) return `${(v / 1e7).toFixed(1)}Cr`;
  if (a >= 1e5) return `${(v / 1e5).toFixed(1)}L`;
  if (a >= 1e3) return `${(v / 1e3).toFixed(a >= 1e4 ? 0 : 1)}K`;
  return fmtNum(v);
}

function Empty() {
  return <p className="flex h-full items-center justify-center text-sm text-muted-foreground">No data for these settings.</p>;
}

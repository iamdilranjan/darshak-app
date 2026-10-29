import { ArrowUpRightIcon, SparklesIcon } from "lucide-react";

// Illustrative sample data for the hero mockup — not real customer numbers.
const kpis = [
  { label: "Revenue", value: "₹48.2L", change: "+12.4%" },
  { label: "Orders", value: "3,912", change: "+8.1%" },
  { label: "Avg. order", value: "₹1,232", change: "+3.9%" },
];

const months = [
  { m: "Jan", v: 42 },
  { m: "Feb", v: 48 },
  { m: "Mar", v: 45 },
  { m: "Apr", v: 58 },
  { m: "May", v: 62 },
  { m: "Jun", v: 71 },
  { m: "Jul", v: 68 },
  { m: "Aug", v: 82 },
];

const regions = [
  { name: "West", share: 38 },
  { name: "South", share: 29 },
  { name: "North", share: 21 },
  { name: "East", share: 12 },
];

export function ProductPreview() {
  const max = Math.max(...months.map((d) => d.v));

  return (
    <div className="relative rounded-2xl border border-border/80 bg-card/80 p-2 shadow-2xl shadow-primary/10 backdrop-blur">
      <div className="overflow-hidden rounded-xl border border-border/60 bg-background">
        {/* Window chrome */}
        <div className="flex items-center gap-2 border-b border-border/60 px-4 py-3">
          <span className="size-2.5 rounded-full bg-border" />
          <span className="size-2.5 rounded-full bg-border" />
          <span className="size-2.5 rounded-full bg-border" />
          <span className="ml-3 truncate text-xs text-muted-foreground">sales_2026.xlsx · Overview</span>
        </div>

        <div className="grid gap-4 p-4 sm:p-5 lg:grid-cols-[1fr_280px]">
          <div className="flex min-w-0 flex-col gap-4">
            <div className="grid grid-cols-3 gap-3">
              {kpis.map((kpi) => (
                <div key={kpi.label} className="rounded-lg border border-border/60 p-3">
                  <p className="text-[11px] text-muted-foreground">{kpi.label}</p>
                  <p className="mt-1 text-sm font-semibold sm:text-base">{kpi.value}</p>
                  <p className="mt-0.5 flex items-center gap-0.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                    <ArrowUpRightIcon className="size-3" />
                    {kpi.change}
                  </p>
                </div>
              ))}
            </div>

            <div className="rounded-lg border border-border/60 p-4">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium">Monthly revenue</p>
                <p className="text-[11px] text-muted-foreground">2026</p>
              </div>
              <div className="mt-4 flex h-32 items-end gap-2">
                {months.map((d, i) => (
                  <div key={d.m} className="flex h-full flex-1 flex-col items-center gap-1.5">
                    <div className="flex w-full flex-1 items-end">
                      <div
                        className={i === months.length - 1 ? "w-full rounded-sm bg-primary" : "w-full rounded-sm bg-primary/25"}
                        style={{ height: `${(d.v / max) * 100}%` }}
                      />
                    </div>
                    <span className="text-[10px] text-muted-foreground">{d.m}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-lg border border-border/60 p-4">
              <p className="text-xs font-medium">Revenue by region</p>
              <div className="mt-3 flex flex-col gap-2">
                {regions.map((r) => (
                  <div key={r.name} className="flex items-center gap-3 text-[11px]">
                    <span className="w-10 text-muted-foreground">{r.name}</span>
                    <div className="h-2 flex-1 rounded-full bg-muted">
                      <div className="h-2 rounded-full bg-chart-2" style={{ width: `${r.share * 2.4}%` }} />
                    </div>
                    <span className="w-8 text-right tabular-nums">{r.share}%</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* AI chat panel */}
          <div className="flex flex-col gap-3 rounded-lg border border-border/60 bg-muted/40 p-3">
            <div className="flex items-center gap-2 text-xs font-medium">
              <SparklesIcon className="size-3.5 text-primary" />
              Ask Darshak
            </div>
            <div className="ml-6 rounded-lg rounded-tr-sm bg-primary px-3 py-2 text-xs text-primary-foreground">
              Which region grew fastest this quarter?
            </div>
            <div className="mr-4 flex flex-col gap-2 rounded-lg rounded-tl-sm border border-border/60 bg-background px-3 py-2.5 text-xs leading-relaxed">
              <p>
                <span className="font-semibold">West</span> grew fastest at{" "}
                <span className="font-semibold text-emerald-600 dark:text-emerald-400">+18.2%</span> QoQ, driven
                by Electronics.
              </p>
              <pre className="overflow-hidden rounded-md bg-muted px-2 py-1.5 font-mono text-[10px] leading-relaxed text-muted-foreground">
{`SELECT region, growth
FROM sales_by_quarter
ORDER BY growth DESC`}
              </pre>
            </div>
            <div className="mt-auto rounded-md border border-border/60 bg-background px-3 py-2 text-[11px] text-muted-foreground">
              Ask anything about your data…
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

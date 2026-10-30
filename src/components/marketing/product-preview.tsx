import {
  ArrowUpRightIcon,
  IndianRupeeIcon,
  ShoppingBagIcon,
  SparklesIcon,
  TrendingUpIcon,
} from "lucide-react";

import { BrandLogo } from "@/components/connectors/brand-logo";
import { TypeOnce } from "@/components/motion/type-once";
import { cn } from "@/lib/utils";

// Illustrative sample data for the hero mockup — not real customer numbers.
const kpis: { label: string; value: string; change: string; icon: typeof IndianRupeeIcon }[] = [
  { label: "Revenue", value: "₹48.2L", change: "12.4%", icon: IndianRupeeIcon },
  { label: "Orders", value: "3,912", change: "8.1%", icon: ShoppingBagIcon },
  { label: "Avg. order", value: "₹1,232", change: "3.9%", icon: TrendingUpIcon },
];

// The last two months are the forecast.
const months = [
  { m: "Mar", v: 45 },
  { m: "Apr", v: 58 },
  { m: "May", v: 62 },
  { m: "Jun", v: 71 },
  { m: "Jul", v: 68 },
  { m: "Aug", v: 82 },
  { m: "Sep", v: 86, f: true },
  { m: "Oct", v: 91, f: true },
];

// The validated chart palette, one colour per region.
const REGION_COLORS = ["#3538CD", "#C77D00", "#0E9384", "#E41F07"];

const regions = [
  { name: "West", share: 38 },
  { name: "South", share: 29 },
  { name: "North", share: 21 },
  { name: "East", share: 12 },
];

export function ProductPreview() {
  const max = Math.max(...months.map((d) => d.v));

  return (
    <div className="@container overflow-hidden rounded-lg border border-border bg-background shadow-card-lg">
      <div className="flex items-center gap-3 border-b border-border bg-card px-4 py-3">
        <BrandLogo brand="shopify" size="sm" />
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">Shopify orders</p>
          <p className="text-xs text-muted-foreground">12,480 rows · synced 2 min ago</p>
        </div>
        <span className="ml-auto flex items-center gap-1.5 rounded-md bg-[#E8F9E8] px-2 py-1 text-xs font-medium text-[#179F14]">
          <span className="size-1.5 animate-pulse rounded-full bg-[#179F14]" />
          Live
        </span>
      </div>

      <div className="grid gap-3 p-3 @lg:p-4 @3xl:grid-cols-[1fr_260px]">
        <div className="flex min-w-0 flex-col gap-3">
          <div className="grid grid-cols-3 gap-3">
            {kpis.map((kpi) => (
              <div key={kpi.label} className="rounded-md border border-border bg-card p-3 shadow-card">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs text-muted-foreground">{kpi.label}</p>
                  <span className="hidden size-7 items-center justify-center rounded-[5px] border border-[#E2E8F0] bg-[#F8FAFC] text-[#0F172A] @xl:flex"><kpi.icon className="size-3.5" /></span>
                </div>
                <p className="mt-1 text-base font-semibold @xl:text-lg">{kpi.value}</p>
                <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-0.5 rounded bg-[#E8F9E8] px-1 font-medium text-[#179F14]">
                    <ArrowUpRightIcon className="size-3" />
                    {kpi.change}
                  </span>
                  <span className="hidden @3xl:inline">vs last month</span>
                </p>
              </div>
            ))}
          </div>

          <div className="rounded-md border border-border bg-card p-4 shadow-card">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium">Monthly revenue</p>
              <span className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
                <span className="size-2 rounded-sm border border-dashed border-[#3538CD]/60" /> Forecast
              </span>
            </div>
            <div className="mt-4 flex h-32 items-end gap-2">
              {months.map((d, i) => (
                <div key={d.m} className="flex h-full flex-1 flex-col items-center gap-1.5">
                  <div className="flex w-full flex-1 items-end">
                    <div
                      className={cn(
                        "w-full origin-bottom animate-grow-up rounded-t",
                        d.f ? "border border-b-0 border-dashed border-[#3538CD]/60 bg-[#F3F4FC]" : i === months.length - 3 ? "bg-[#3538CD]" : "bg-[#C9CBF2]",
                      )}
                      style={{ height: `${(d.v / max) * 100}%`, animationDelay: `${300 + i * 80}ms` }}
                    />
                  </div>
                  <span className="text-[10px] text-muted-foreground">{d.m}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-md border border-border bg-card p-4 shadow-card">
            <p className="text-sm font-medium">Revenue by region</p>
            <div className="mt-3 flex flex-col gap-2.5">
              {regions.map((r) => (
                <div key={r.name} className="flex items-center gap-3 text-xs">
                  <span className="w-10 text-muted-foreground">{r.name}</span>
                  <div className="h-1.5 flex-1 rounded-full bg-muted">
                    <div
                      className="h-1.5 origin-left animate-[grow-x_1s_cubic-bezier(0.22,1,0.36,1)_both] rounded-full"
                      style={{ background: REGION_COLORS[regions.indexOf(r)], width: `${r.share * 2.4}%`, animationDelay: `${600 + regions.indexOf(r) * 120}ms` }}
                    />
                  </div>
                  <span className="w-8 text-right font-medium tabular-nums">{r.share}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* AI chat panel — shown when the preview is wide enough */}
        <div className="hidden flex-col gap-3 @3xl:flex rounded-md border border-border bg-card p-3 shadow-card">
          <div className="flex items-center gap-2 border-b border-border pb-3 text-sm font-medium">
            <SparklesIcon className="size-4 text-primary" />
            Ask Darshak
          </div>
          <div className="ml-6 rounded-md bg-primary px-3 py-2 text-xs text-primary-foreground">
            <TypeOnce text="July mein revenue kyun gira?" delay={700} speed={35} />
          </div>
          <div className="mr-4 flex flex-col gap-2 rounded-md bg-muted px-3 py-2.5 text-xs leading-relaxed text-foreground">
            <p className="min-h-[2lh]">
              <TypeOnce text="Revenue fell 4% in July. South (−₹1.1L) and Bags (−₹62K) explain most of it." delay={2400} speed={20}>
                Revenue fell <span className="font-semibold text-[#D81A1A]">4%</span> in July.{" "}
                <span className="font-semibold">South</span> (−₹1.1L) and <span className="font-semibold">Bags</span> (−₹62K) explain most
                of it.
              </TypeOnce>
            </p>
            <div style={{ animationDelay: "4.2s" }} className="flex animate-fade-up flex-col gap-1 rounded border border-border bg-card px-2 py-2">
              {[
                { l: "South", v: -62 },
                { l: "Bags", v: -35 },
                { l: "West", v: 18 },
              ].map((r) => (
                <div key={r.l} className="grid grid-cols-[38px_1fr] items-center gap-2 text-[10px]">
                  <span className="text-muted-foreground">{r.l}</span>
                  <div className="relative h-2">
                    <span className="absolute top-0 left-1/2 h-2 w-px bg-border" />
                    <span
                      className={cn("absolute top-0 h-2 rounded-sm", r.v < 0 ? "right-1/2 bg-[#D81A1A]" : "left-1/2 bg-[#179F14]")}
                      style={{ width: `${Math.abs(r.v) / 2}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="mt-auto rounded-md border border-border px-3 py-2 text-xs text-muted-foreground">
            Ask anything about your data…
          </div>
        </div>
      </div>
    </div>
  );
}

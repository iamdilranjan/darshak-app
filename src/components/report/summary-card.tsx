"use client";

import { ChevronDownIcon, SparklesIcon } from "lucide-react";
import { useState } from "react";

import { InsightCard } from "@/components/datasets/insight-card";
import { fmtNum, type Analysis, type Insight } from "@/lib/datasets/analyze";
import { bucketLabel } from "@/lib/query/engine";
import { forecastSeries } from "@/lib/query/forecast";

// "Revenue next month: about ₹8.1L (likely ₹7.2L–9.0L)", from the monthly trend chart.
function forecastInsight(analysis: Analysis): Insight | null {
  const trend = analysis.charts.find((c) => c.id === "trend" && c.kind === "line");
  if (!trend || trend.data[0]?.label.length !== 7) return null;
  const [next] = forecastSeries(trend.data, 1, "month") ?? [];
  if (!next) return null;
  const last = trend.data[trend.data.length - 1].value;
  const up = next.value >= last;
  return {
    kind: "forecast",
    title: `${trend.valueLabel} in ${bucketLabel(next.label)}: about ${fmtNum(next.value)}`,
    detail: `Likely between ${fmtNum(next.low)} and ${fmtNum(next.high)}, ${up ? "up" : "down"} from ${fmtNum(last)} — a straight-line trend estimate that ignores seasonality.`,
    tone: up ? "positive" : "negative",
  };
}

// Plain-language summary of the file plus its key insights, computed at upload.
export function SummaryCard({ analysis, filtered }: { analysis: Analysis; filtered: boolean }) {
  const [open, setOpen] = useState(false);
  const [summary, ...rest] = analysis.insights;
  const forecast = forecastInsight(analysis);
  const headline = [...(forecast ? [forecast] : []), ...rest.filter((i) => i.kind !== "missing")].slice(0, 3);
  const more = rest.filter((i) => !headline.includes(i));

  return (
    <section className="rounded-md border border-border bg-card shadow-card">
      <div className="flex items-start gap-3 px-5 pt-4">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-accent text-primary">
          <SparklesIcon className="size-4" />
        </span>
        <div className="min-w-0">
          <h2 className="text-base font-semibold text-foreground">Summary</h2>
          {summary && (
            <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">
              <span className="font-medium text-foreground">{summary.title}.</span> {summary.detail}
              {headline.length > 0 && ` ${headline.map((i) => i.title).join(". ")}.`}
            </p>
          )}
          {filtered && (
            <p className="mt-1 text-xs text-[#8A5700]">Summary covers the whole file; KPIs and charts below follow your filters.</p>
          )}
        </div>
      </div>
      <div className="grid gap-3 p-4 md:grid-cols-3">
        {headline.map((insight, i) => (
          <InsightCard key={`${insight.kind}-${i}`} insight={insight} index={i} />
        ))}
      </div>
      {more.length > 0 && (
        <div className="border-t border-border px-4 pb-3">
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            className="flex items-center gap-1 py-2 text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            <ChevronDownIcon className={open ? "size-4 rotate-180 transition-transform" : "size-4 transition-transform"} />
            {open ? "Hide" : `${more.length} more insight${more.length > 1 ? "s" : ""}`}
          </button>
          {open && (
            <div className="grid gap-3 md:grid-cols-3">
              {more.map((insight, i) => (
                <InsightCard key={`${insight.kind}-more-${i}`} insight={insight} index={i} />
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}

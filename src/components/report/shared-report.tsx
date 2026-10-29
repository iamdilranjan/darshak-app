"use client";

import { SparklesIcon } from "lucide-react";
import Link from "next/link";

import { Logo } from "@/components/brand/logo";
import { WidgetView } from "@/components/dashboards/widget-view";
import { InsightCard } from "@/components/datasets/insight-card";
import { buttonVariants } from "@/components/ui/button";
import type { ShareSnapshot } from "@/lib/reports/share";

const ROW = 40;
const GAP = 16;

// Public, read-only view of a report snapshot.
export function SharedReport({ snapshot, sharedAt }: { snapshot: ShareSnapshot; sharedAt: string }) {
  return (
    <div className="flex min-h-svh flex-col">
      <header className="border-b border-border bg-card print:hidden">
        <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between px-4 sm:px-6">
          <Logo />
          <Link href="/login" className={buttonVariants({ size: "sm" })}>
            Try Darshak free
          </Link>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-4 p-4 sm:p-6">
        <div>
          <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">Shared report · read-only</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-foreground">{snapshot.name}</h1>
          <p className="mt-1 text-xs text-muted-foreground">
            {snapshot.rowCount.toLocaleString("en-IN")} rows · snapshot from{" "}
            {new Date(sharedAt).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" })}
            {snapshot.filters && ` · ${snapshot.filters}`}
          </p>
        </div>

        {snapshot.summary && (
          <section className="rounded-md border border-border bg-card shadow-card">
            <div className="flex items-start gap-3 px-5 pt-4">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-accent text-primary">
                <SparklesIcon className="size-4" />
              </span>
              <div>
                <h2 className="text-base font-semibold text-foreground">Summary</h2>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  <span className="font-medium text-foreground">{snapshot.summary.title}.</span> {snapshot.summary.detail}
                </p>
              </div>
            </div>
            <div className="grid gap-3 p-4 md:grid-cols-3">
              {snapshot.insights.map((insight, i) => (
                <InsightCard key={i} insight={insight} index={i} />
              ))}
            </div>
          </section>
        )}

        {/* Same arrangement as the report, as a static 12-column grid (stacked on phones). */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
          {snapshot.widgets.map((w, i) => (
            <div
              key={i}
              className="flex flex-col rounded-md border border-border bg-card shadow-card md:[grid-column:span_var(--span)/span_var(--span)]"
              style={{ "--span": w.place.w, height: w.place.h * ROW + (w.place.h - 1) * GAP } as React.CSSProperties}
            >
              <p className="truncate px-3 py-2 text-sm font-medium text-muted-foreground">{w.config.title}</p>
              <div className="min-h-0 flex-1 px-3 pb-3">
                <WidgetView config={w.config} result={w.result} />
              </div>
            </div>
          ))}
        </div>

        <p className="py-4 text-center text-xs text-muted-foreground">
          Made with Darshak — upload a spreadsheet, get a report like this in seconds.
        </p>
      </main>
    </div>
  );
}

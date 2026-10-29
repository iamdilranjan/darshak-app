"use client";

import { ChevronRightIcon, DatabaseIcon, FileSpreadsheetIcon, SearchIcon, Sheet as SheetIcon, TrendingUpIcon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { IconTile } from "@/components/icon-tile";
import { Input } from "@/components/ui/input";
import type { ReportSummary } from "@/lib/reports/queries";

const SOURCE = {
  upload: { icon: FileSpreadsheetIcon, tone: "teal", label: "File" },
  gsheet: { icon: SheetIcon, tone: "success", label: "Google Sheet" },
  database: { icon: DatabaseIcon, tone: "info", label: "Database" },
} as const;

const date = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

export function ReportsGrid({
  reports,
  title = "All reports",
  total,
  search = true,
  action,
}: {
  reports: ReportSummary[];
  title?: string;
  total?: number;
  search?: boolean;
  action?: React.ReactNode;
}) {
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const shown = q ? reports.filter((r) => `${r.name} ${r.fileName}`.toLowerCase().includes(q)) : reports;

  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-base font-semibold text-foreground">
          {title} <span className="font-normal text-muted-foreground">({total ?? reports.length})</span>
        </h2>
        {action}
        {search && reports.length > 3 && (
          <div className="relative w-full sm:w-64">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search reports" className="pl-8" aria-label="Search reports" />
          </div>
        )}
      </div>
      {shown.length === 0 ? (
        <p className="rounded-md border border-dashed border-border bg-card p-6 text-center text-sm text-muted-foreground">
          No report matches &ldquo;{query}&rdquo;.
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((r) => {
            const src = SOURCE[r.sourceKind] ?? SOURCE.upload;
            return (
              <Link
                key={r.id}
                href={`/app/reports/${r.id}`}
                className="group flex flex-col gap-3 rounded-md border border-border bg-card p-4 shadow-card transition-shadow hover:shadow-card-lg"
              >
                <div className="flex items-center gap-3">
                  <IconTile icon={src.icon} tone={src.tone} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-foreground group-hover:text-primary">{r.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {r.rowCount.toLocaleString("en-IN")} rows · {r.columnCount} columns
                    </p>
                  </div>
                  <ChevronRightIcon className="size-4 text-muted-foreground" />
                </div>
                {r.headline && (
                  <p className="rounded bg-muted/60 px-2.5 py-1.5 text-xs text-foreground">
                    <TrendingUpIcon className="mr-1 inline size-3.5 text-primary" />
                    {r.headline}
                  </p>
                )}
                <div className="mt-auto flex items-center justify-between text-[11px] text-muted-foreground">
                  <span className="flex items-center gap-1.5">
                    {r.sourceKind !== "upload" && <span className="size-1.5 rounded-full bg-[#179F14]" />}
                    {src.label}
                    {r.sourceKind !== "upload" ? " · Live" : ""}
                  </span>
                  <span>{r.syncedAt ? `Synced ${date(r.syncedAt)}` : `Added ${date(r.createdAt)}`}</span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}

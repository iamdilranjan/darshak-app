import { ChevronDownIcon, DatabaseIcon } from "lucide-react";

import { ColumnTypeBadge } from "@/components/datasets/column-type-badge";
import { MetricsEditor } from "@/components/datasets/metrics-editor";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { fmtNum, type ColumnStats } from "@/lib/datasets/analyze";
import type { Report } from "@/lib/reports/queries";

// The raw-data corner of a report: columns, custom metrics and a preview. Collapsed by default.
export function DataDetails({ dataset, emailUpdates }: { dataset: Report["dataset"]; emailUpdates?: React.ReactNode }) {
  return (
    <details className="group rounded-md border border-border bg-card shadow-card">
      <summary className="flex cursor-pointer list-none items-center gap-3 px-5 py-3.5 [&::-webkit-details-marker]:hidden">
        <DatabaseIcon className="size-4 text-muted-foreground" />
        <span className="text-base font-semibold text-foreground">Data</span>
        <span className="text-xs text-muted-foreground">
          {dataset.columnCount} columns · {dataset.metrics.length} custom metric{dataset.metrics.length === 1 ? "" : "s"} · preview
        </span>
        <ChevronDownIcon className="ml-auto size-4 text-muted-foreground transition-transform group-open:rotate-180" />
      </summary>

      <div className="flex flex-col gap-4 border-t border-border p-4">
        {emailUpdates}
        <div className="grid gap-px overflow-hidden rounded-md border border-border bg-border sm:grid-cols-2 lg:grid-cols-3">
          {dataset.columns.map((col) => (
            <div key={col.name} className="flex flex-col gap-1.5 bg-card px-4 py-3">
              <div className="flex items-center justify-between gap-2">
                <p className="truncate text-sm font-medium text-foreground" title={col.name}>
                  {col.name}
                </p>
                <ColumnTypeBadge type={col.type} />
              </div>
              <p className="text-xs text-muted-foreground">
                {col.uniqueCount.toLocaleString("en-IN")} unique ·{" "}
                <span className={col.nullCount > 0 ? "text-[#D98900]" : undefined}>{col.nullCount.toLocaleString("en-IN")} empty</span>
              </p>
              {dataset.analysis?.stats[col.name] ? (
                <p className="text-xs text-foreground">{describeStats(dataset.analysis.stats[col.name])}</p>
              ) : (
                col.sample.length > 0 && <p className="truncate text-xs text-muted-foreground">e.g. {col.sample.slice(0, 3).join(", ")}</p>
              )}
            </div>
          ))}
        </div>

        <MetricsEditor
          datasetId={dataset.id}
          orgId={dataset.orgId}
          columns={dataset.columns}
          sampleRow={dataset.preview[0]}
          metrics={dataset.metrics}
        />

        <div className="overflow-hidden rounded-md border border-border">
          <p className="border-b border-border px-4 py-2.5 text-xs text-muted-foreground">
            First {dataset.preview.length.toLocaleString("en-IN")} of {dataset.rowCount.toLocaleString("en-IN")} rows
          </p>
          <div className="max-h-[420px] overflow-auto">
            <Table>
              <TableHeader className="sticky top-0 z-10 bg-muted">
                <TableRow>
                  <TableHead className="w-12 pl-4 text-muted-foreground">#</TableHead>
                  {dataset.columns.map((col) => (
                    <TableHead key={col.name} className="whitespace-nowrap">
                      {col.name}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {dataset.preview.map((row, i) => (
                  <TableRow key={i}>
                    <TableCell className="pl-4 text-xs text-muted-foreground tabular-nums">{i + 1}</TableCell>
                    {row.map((cell, j) => (
                      <TableCell
                        key={j}
                        className={
                          dataset.columns[j]?.type === "integer" || dataset.columns[j]?.type === "number"
                            ? "text-right tabular-nums"
                            : "max-w-64 truncate"
                        }
                      >
                        {cell === null ? <span className="text-muted-foreground/60">—</span> : String(cell)}
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      </div>
    </details>
  );
}

function describeStats(stats: ColumnStats) {
  switch (stats.kind) {
    case "numeric":
      return `${fmtNum(stats.min)} – ${fmtNum(stats.max)} · avg ${fmtNum(stats.mean)}`;
    case "date":
      return `${formatDay(stats.min)} – ${formatDay(stats.max)}`;
    case "category":
      return stats.top[0] ? `Most common: ${stats.top[0].value} (${stats.top[0].count.toLocaleString("en-IN")})` : "";
  }
}

function formatDay(iso: string) {
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

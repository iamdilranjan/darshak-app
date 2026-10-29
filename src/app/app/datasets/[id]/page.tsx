import { ChevronLeftIcon, Columns3Icon, HardDriveIcon, Rows3Icon } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { ColumnTypeBadge } from "@/components/datasets/column-type-badge";
import { DeleteDatasetButton } from "@/components/datasets/delete-dataset-button";
import { IconTile } from "@/components/icon-tile";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatBytes } from "@/lib/datasets/parse";
import { getDataset } from "@/lib/datasets/queries";

export default function DatasetPage({ params }: PageProps<"/app/datasets/[id]">) {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-5 p-4 sm:p-6">
      <Link
        href="/app/datasets"
        className="flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-primary"
      >
        <ChevronLeftIcon className="size-4" />
        Datasets
      </Link>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-md bg-muted" />}>
        <DatasetContent params={params} />
      </Suspense>
    </div>
  );
}

export async function generateMetadata({ params }: PageProps<"/app/datasets/[id]">) {
  const { id } = await params;
  const dataset = await getDataset(id);
  return { title: dataset ? `${dataset.name} — Darshak` : "Dataset — Darshak" };
}

async function DatasetContent({ params }: Pick<PageProps<"/app/datasets/[id]">, "params">) {
  const { id } = await params;
  const dataset = await getDataset(id);
  if (!dataset) notFound();

  const stats = [
    { label: "Rows", value: dataset.rowCount.toLocaleString("en-IN"), icon: Rows3Icon, tone: "primary" as const },
    { label: "Columns", value: String(dataset.columnCount), icon: Columns3Icon, tone: "info" as const },
    { label: "File size", value: formatBytes(dataset.fileSize), icon: HardDriveIcon, tone: "teal" as const },
  ];

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="truncate text-xl font-bold tracking-tight text-foreground">{dataset.name}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {dataset.fileName} · uploaded{" "}
            {new Date(dataset.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
          </p>
        </div>
        <DeleteDatasetButton id={dataset.id} name={dataset.name} filePath={dataset.filePath} />
      </div>

      <div className="grid grid-cols-3 gap-4">
        {stats.map((s) => (
          <div key={s.label} className="flex items-center gap-3 rounded-md border border-border bg-card p-4 shadow-card">
            <IconTile icon={s.icon} tone={s.tone} className="hidden sm:flex" />
            <div>
              <p className="text-sm text-muted-foreground">{s.label}</p>
              <p className="text-lg font-bold text-foreground">{s.value}</p>
            </div>
          </div>
        ))}
      </div>

      <section className="rounded-md border border-border bg-card shadow-card">
        <div className="border-b border-border px-5 py-3.5">
          <h2 className="text-base font-semibold text-foreground">Columns</h2>
        </div>
        <div className="grid gap-px bg-border sm:grid-cols-2 lg:grid-cols-3">
          {dataset.columns.map((col) => (
            <div key={col.name} className="flex flex-col gap-2 bg-card px-5 py-4">
              <div className="flex items-center justify-between gap-2">
                <p className="truncate text-sm font-medium text-foreground" title={col.name}>
                  {col.name}
                </p>
                <ColumnTypeBadge type={col.type} />
              </div>
              <p className="text-xs text-muted-foreground">
                {col.uniqueCount.toLocaleString("en-IN")} unique ·{" "}
                <span className={col.nullCount > 0 ? "text-[#D98900]" : undefined}>
                  {col.nullCount.toLocaleString("en-IN")} empty
                </span>
              </p>
              {col.sample.length > 0 && (
                <p className="truncate text-xs text-muted-foreground" title={col.sample.join(", ")}>
                  e.g. {col.sample.slice(0, 3).join(", ")}
                </p>
              )}
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-md border border-border bg-card shadow-card">
        <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
          <h2 className="text-base font-semibold text-foreground">Preview</h2>
          <span className="text-xs text-muted-foreground">
            First {dataset.preview.length.toLocaleString("en-IN")} of {dataset.rowCount.toLocaleString("en-IN")} rows
          </span>
        </div>
        <div className="max-h-[480px] overflow-auto">
          <Table>
            <TableHeader className="sticky top-0 z-10 bg-muted">
              <TableRow>
                <TableHead className="w-12 pl-5 text-muted-foreground">#</TableHead>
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
                  <TableCell className="pl-5 text-xs text-muted-foreground tabular-nums">{i + 1}</TableCell>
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
      </section>
    </>
  );
}

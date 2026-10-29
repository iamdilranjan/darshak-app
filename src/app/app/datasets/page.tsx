import { DatabaseIcon, FileSpreadsheetIcon } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

import { UploadDialog } from "@/components/datasets/upload-dialog";
import { IconTile } from "@/components/icon-tile";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getCurrentWorkspace } from "@/lib/auth";
import { formatBytes } from "@/lib/datasets/parse";
import { listDatasets } from "@/lib/datasets/queries";

export const metadata = { title: "Datasets — Darshak" };

export default function DatasetsPage() {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-5 p-4 sm:p-6">
      <Suspense fallback={<PageSkeleton />}>
        <DatasetsContent />
      </Suspense>
    </div>
  );
}

async function DatasetsContent() {
  const workspace = await getCurrentWorkspace();
  const datasets = await listDatasets(workspace.id);

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground">Datasets</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Files uploaded to {workspace.name}. Only members of this workspace can see them.
          </p>
        </div>
        <UploadDialog orgId={workspace.id} />
      </div>

      {datasets.length === 0 ? (
        <section className="flex flex-col items-center rounded-md border border-dashed border-border bg-card px-6 py-16 text-center shadow-card">
          <IconTile icon={FileSpreadsheetIcon} tone="primary" className="size-14 [&_svg]:size-7" />
          <h2 className="mt-5 text-base font-semibold text-foreground">No datasets yet</h2>
          <p className="mt-1.5 max-w-sm text-sm text-muted-foreground">
            Upload a CSV, Excel or JSON file to get started. Darshak will detect the columns and show a preview.
          </p>
          <div className="mt-5">
            <UploadDialog orgId={workspace.id} />
          </div>
        </section>
      ) : (
        <section className="overflow-hidden rounded-md border border-border bg-card shadow-card">
          <Table>
            <TableHeader className="bg-muted/60">
              <TableRow>
                <TableHead className="pl-5">Name</TableHead>
                <TableHead className="text-right">Rows</TableHead>
                <TableHead className="text-right">Columns</TableHead>
                <TableHead className="hidden text-right sm:table-cell">Size</TableHead>
                <TableHead className="hidden pr-5 md:table-cell">Uploaded</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {datasets.map((d) => (
                <TableRow key={d.id} className="relative">
                  <TableCell className="pl-5">
                    <div className="flex items-center gap-3">
                      <IconTile icon={DatabaseIcon} tone="teal" size="sm" />
                      <div className="min-w-0">
                        <Link
                          href={`/app/datasets/${d.id}`}
                          className="font-medium text-foreground after:absolute after:inset-0 hover:text-primary"
                        >
                          {d.name}
                        </Link>
                        <p className="truncate text-xs text-muted-foreground">{d.fileName}</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{d.rowCount.toLocaleString("en-IN")}</TableCell>
                  <TableCell className="text-right tabular-nums">{d.columnCount}</TableCell>
                  <TableCell className="hidden text-right text-muted-foreground sm:table-cell">
                    {formatBytes(d.fileSize)}
                  </TableCell>
                  <TableCell className="hidden pr-5 text-muted-foreground md:table-cell">
                    {formatDate(d.createdAt)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </section>
      )}
    </>
  );
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

function PageSkeleton() {
  return (
    <>
      <div className="h-12 w-72 animate-pulse rounded-md bg-muted" />
      <div className="h-64 animate-pulse rounded-md bg-muted" />
    </>
  );
}

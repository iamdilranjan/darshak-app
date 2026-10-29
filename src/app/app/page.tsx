import { ChevronRightIcon, FileSpreadsheetIcon, MessagesSquareIcon, TrendingUpIcon, UploadCloudIcon } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

import { DatabaseDialog } from "@/components/connectors/database-dialog";
import { SheetDialog } from "@/components/connectors/sheet-dialog";
import { UploadDialog } from "@/components/datasets/upload-dialog";
import { IconTile } from "@/components/icon-tile";
import { TypeOnce } from "@/components/motion/type-once";
import { Button } from "@/components/ui/button";
import { getCurrentUser, getCurrentWorkspace } from "@/lib/auth";
import { listReports } from "@/lib/reports/queries";

export const metadata = { title: "Home — Darshak" };

export default function HomePage() {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-4 sm:p-6">
      <Suspense fallback={<HomeSkeleton />}>
        <Home />
      </Suspense>
    </div>
  );
}

async function Home() {
  const [user, workspace] = await Promise.all([getCurrentUser(), getCurrentWorkspace()]);
  const reports = await listReports(workspace.id);
  const firstName = user.name.split(/\s+/)[0];

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground">
            <TypeOnce text={`Welcome back, ${firstName}`} speed={40} />
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Upload a file and Darshak turns it into a report — summary, KPIs, charts and an AI analyst, all on one screen.
          </p>
        </div>
        {reports.length > 0 && (
          <div className="flex flex-wrap gap-2">
            <SheetDialog orgId={workspace.id} />
            <DatabaseDialog orgId={workspace.id} />
            <UploadDialog orgId={workspace.id} />
          </div>
        )}
      </div>

      {reports.length === 0 ? (
        <section className="flex flex-col items-center rounded-md border-2 border-dashed border-border bg-card px-6 py-16 text-center shadow-card">
          <IconTile icon={UploadCloudIcon} tone="primary" className="size-16 [&_svg]:size-8" />
          <h2 className="mt-5 text-lg font-semibold text-foreground">Add your first data</h2>
          <p className="mt-1.5 max-w-md text-sm text-muted-foreground">
            Upload a CSV, Excel or JSON file, or connect a Google Sheet or database. You&apos;ll get an instant report you can
            filter, customize and ask questions about.
          </p>
          <div className="mt-6">
            <UploadDialog
              orgId={workspace.id}
              trigger={
                <Button size="lg" className="h-11 px-6">
                  <UploadCloudIcon />
                  Upload a file
                </Button>
              }
            />
          </div>
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            <SheetDialog orgId={workspace.id} />
            <DatabaseDialog orgId={workspace.id} />
          </div>
          <div className="mt-10 grid w-full max-w-2xl gap-3 text-left sm:grid-cols-3">
            {[
              { icon: FileSpreadsheetIcon, tone: "teal" as const, title: "Instant report", text: "Summary, KPIs and charts in seconds." },
              { icon: TrendingUpIcon, tone: "secondary" as const, title: "Filter & compare", text: "Slice by date or category; see changes." },
              { icon: MessagesSquareIcon, tone: "info" as const, title: "Ask the AI", text: "Plain-language answers with charts." },
            ].map((f) => (
              <div key={f.title} className="flex gap-3 rounded-md border border-border bg-background p-3">
                <IconTile icon={f.icon} tone={f.tone} size="sm" />
                <div>
                  <p className="text-sm font-medium text-foreground">{f.title}</p>
                  <p className="text-xs text-muted-foreground">{f.text}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : (
        <section className="flex flex-col gap-3">
          <h2 className="text-sm font-medium text-muted-foreground">Your reports</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {reports.map((r, i) => (
              <Link
                key={r.id}
                href={`/app/reports/${r.id}`}
                style={{ animationDelay: `${i * 60}ms` }}
                className="group flex animate-fade-up flex-col gap-3 rounded-md border border-border bg-card p-4 shadow-card transition-shadow hover:shadow-card-lg"
              >
                <div className="flex items-center gap-3">
                  <IconTile icon={FileSpreadsheetIcon} tone="teal" />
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
                <p className="text-[11px] text-muted-foreground">
                  Uploaded {new Date(r.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </>
  );
}

function HomeSkeleton() {
  return (
    <>
      <div className="h-12 w-80 animate-pulse rounded-md bg-muted" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-32 animate-pulse rounded-md bg-muted" />
        ))}
      </div>
    </>
  );
}

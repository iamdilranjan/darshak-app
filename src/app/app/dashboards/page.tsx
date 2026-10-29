import { ChevronRightIcon, LayoutDashboardIcon } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

import { CreateDashboardButton } from "@/components/dashboards/create-dashboard-button";
import { IconTile } from "@/components/icon-tile";
import { getCurrentWorkspace } from "@/lib/auth";
import { listDashboards } from "@/lib/dashboards/queries";

export const metadata = { title: "Dashboards — Darshak" };

export default function DashboardsPage() {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-5 p-4 sm:p-6">
      <Suspense fallback={<div className="h-64 animate-pulse rounded-md bg-muted" />}>
        <DashboardsContent />
      </Suspense>
    </div>
  );
}

async function DashboardsContent() {
  const workspace = await getCurrentWorkspace();
  const dashboards = await listDashboards(workspace.id);

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground">Dashboards</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Build your own views with KPIs, charts and tables. Everyone in {workspace.name} can see them.
          </p>
        </div>
        <CreateDashboardButton orgId={workspace.id} />
      </div>

      {dashboards.length === 0 ? (
        <section className="flex flex-col items-center rounded-md border border-dashed border-border bg-card px-6 py-16 text-center shadow-card">
          <IconTile icon={LayoutDashboardIcon} tone="secondary" className="size-14 [&_svg]:size-7" />
          <h2 className="mt-5 text-base font-semibold text-foreground">No dashboards yet</h2>
          <p className="mt-1.5 mb-5 max-w-sm text-sm text-muted-foreground">
            Create a dashboard, then add KPIs and charts from any dataset. Drag and resize them to fit your team.
          </p>
          <CreateDashboardButton orgId={workspace.id} />
        </section>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {dashboards.map((d) => (
            <Link
              key={d.id}
              href={`/app/dashboards/${d.id}`}
              className="group flex items-center gap-3 rounded-md border border-border bg-card p-4 shadow-card transition-shadow hover:shadow-card-lg"
            >
              <IconTile icon={LayoutDashboardIcon} tone="secondary" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-foreground group-hover:text-primary">{d.name}</p>
                <p className="text-xs text-muted-foreground">
                  {d.widgetCount} widget{d.widgetCount === 1 ? "" : "s"} · updated{" "}
                  {new Date(d.updatedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                </p>
              </div>
              <ChevronRightIcon className="size-4 text-muted-foreground" />
            </Link>
          ))}
        </div>
      )}
    </>
  );
}

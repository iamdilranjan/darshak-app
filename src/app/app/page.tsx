import {
  CheckCircle2Icon,
  ChevronRightIcon,
  CircleIcon,
  DatabaseIcon,
  FileSpreadsheetIcon,
  LayoutDashboardIcon,
  MessagesSquareIcon,
  UsersIcon,
} from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

import { UploadDialog } from "@/components/datasets/upload-dialog";
import { IconTile, type IconTone } from "@/components/icon-tile";
import { TypeOnce } from "@/components/motion/type-once";
import { getCurrentUser, getCurrentWorkspace } from "@/lib/auth";
import { listDashboards } from "@/lib/dashboards/queries";
import { listDatasets } from "@/lib/datasets/queries";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Overview — Darshak" };

export default function OverviewPage() {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-5 p-4 sm:p-6">
      <Suspense fallback={<OverviewSkeleton />}>
        <Overview />
      </Suspense>
    </div>
  );
}

async function Overview() {
  const [user, workspace] = await Promise.all([getCurrentUser(), getCurrentWorkspace()]);
  const supabase = await createClient();
  const [datasets, dashboards, { count: memberCount }] = await Promise.all([
    listDatasets(workspace.id),
    listDashboards(workspace.id),
    supabase.from("members").select("*", { count: "exact", head: true }).eq("org_id", workspace.id),
  ]);
  const members = memberCount ?? 1;
  const firstName = user.name.split(/\s+/)[0];

  const stats: { label: string; value: number; icon: typeof DatabaseIcon; tone: IconTone }[] = [
    { label: "Datasets", value: datasets.length, icon: DatabaseIcon, tone: "primary" },
    { label: "Dashboards", value: dashboards.length, icon: LayoutDashboardIcon, tone: "secondary" },
    { label: "AI questions", value: 0, icon: MessagesSquareIcon, tone: "info" },
    { label: "Members", value: members, icon: UsersIcon, tone: "teal" },
  ];

  const steps = [
    { title: "Upload a dataset", description: "Add a CSV, Excel or JSON file to your workspace.", done: datasets.length > 0 },
    { title: "Review AI insights", description: "See trends, outliers and key metrics found automatically.", done: datasets.length > 0 },
    { title: "Build a dashboard", description: "Arrange charts and metrics the way your team needs them.", done: dashboards.some((d) => d.widgetCount > 0) },
    { title: "Ask a question", description: "Chat with your data in plain English.", done: false },
    { title: "Invite your team", description: "Share the workspace with colleagues and set roles.", done: members > 1 },
  ];
  const doneCount = steps.filter((s) => s.done).length;

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground">
            <TypeOnce text={`Welcome back, ${firstName}`} speed={40} />
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">Here&apos;s what&apos;s happening in {workspace.name}.</p>
        </div>
        <UploadDialog orgId={workspace.id} />
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map((stat, i) => (
          <div
            key={stat.label}
            style={{ animationDelay: `${i * 80}ms` }}
            className="flex animate-fade-up items-center gap-3 rounded-md border border-border bg-card p-4 shadow-card"
          >
            <IconTile icon={stat.icon} tone={stat.tone} className="size-11" />
            <div>
              <p className="text-sm text-muted-foreground">{stat.label}</p>
              <p className="text-xl font-bold text-foreground">{stat.value}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        <section
          style={{ animationDelay: "250ms" }}
          className="flex animate-fade-up flex-col rounded-md border border-border bg-card shadow-card"
        >
          <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
            <h2 className="text-base font-semibold text-foreground">Recent datasets</h2>
            {datasets.length > 0 && (
              <Link href="/app/datasets" className="text-sm font-medium text-primary hover:underline">
                View all
              </Link>
            )}
          </div>

          {datasets.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center px-6 py-14 text-center">
              <IconTile icon={FileSpreadsheetIcon} tone="primary" className="size-14 [&_svg]:size-7" />
              <h3 className="mt-5 text-base font-semibold text-foreground">No datasets yet</h3>
              <p className="mt-1.5 mb-5 max-w-sm text-sm text-muted-foreground">
                Upload a CSV, Excel or JSON file and Darshak will analyze it in seconds.
              </p>
              <UploadDialog orgId={workspace.id} />
            </div>
          ) : (
            <ul className="flex flex-col divide-y divide-border">
              {datasets.slice(0, 5).map((d) => (
                <li key={d.id}>
                  <Link
                    href={`/app/datasets/${d.id}`}
                    className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-muted/50"
                  >
                    <IconTile icon={DatabaseIcon} tone="teal" size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-foreground">{d.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {d.rowCount.toLocaleString("en-IN")} rows · {d.columnCount} columns
                      </p>
                    </div>
                    <ChevronRightIcon className="size-4 text-muted-foreground" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section
          style={{ animationDelay: "350ms" }}
          className="animate-fade-up rounded-md border border-border bg-card shadow-card"
        >
          <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
            <h2 className="text-base font-semibold text-foreground">Getting started</h2>
            <span className="rounded-md bg-accent px-2 py-0.5 text-xs font-medium text-accent-foreground">
              {doneCount} / {steps.length}
            </span>
          </div>
          <ol className="flex flex-col divide-y divide-border">
            {steps.map((step) => (
              <li key={step.title} className="flex gap-3 px-5 py-3.5">
                {step.done ? (
                  <CheckCircle2Icon className="mt-0.5 size-4 shrink-0 text-[#179F14]" />
                ) : (
                  <CircleIcon className="mt-0.5 size-4 shrink-0 text-border" />
                )}
                <div>
                  <p
                    className={
                      step.done ? "text-sm font-medium text-muted-foreground line-through" : "text-sm font-medium text-foreground"
                    }
                  >
                    {step.title}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">{step.description}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </>
  );
}

function OverviewSkeleton() {
  return (
    <>
      <div className="h-12 w-72 animate-pulse rounded-md bg-muted" />
      <div className="h-[84px] animate-pulse rounded-md bg-muted" />
      <div className="h-80 animate-pulse rounded-md bg-muted" />
    </>
  );
}

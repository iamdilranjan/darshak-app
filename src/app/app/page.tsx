import {
  CircleIcon,
  DatabaseIcon,
  FileSpreadsheetIcon,
  LayoutDashboardIcon,
  MessagesSquareIcon,
  UploadCloudIcon,
  UsersIcon,
} from "lucide-react";
import { Suspense } from "react";

import { IconTile, type IconTone } from "@/components/icon-tile";
import { TypeOnce } from "@/components/motion/type-once";
import { Button } from "@/components/ui/button";
import { getCurrentUser, getWorkspaces } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Overview — Darshak" };

const steps = [
  { title: "Upload a dataset", description: "Add a CSV, Excel or JSON file to your workspace." },
  { title: "Review AI insights", description: "See trends, outliers and key metrics found automatically." },
  { title: "Build a dashboard", description: "Arrange charts and metrics the way your team needs them." },
  { title: "Ask a question", description: "Chat with your data in plain English." },
  { title: "Invite your team", description: "Share the workspace with colleagues and set roles." },
];

export default function OverviewPage() {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-5 p-4 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Suspense fallback={<div className="h-7 w-56 animate-pulse rounded-md bg-muted" />}>
            <Greeting />
          </Suspense>
          <p className="mt-1 text-sm text-muted-foreground">Here&apos;s what&apos;s happening in your workspace.</p>
        </div>
        <Button disabled>
          <UploadCloudIcon />
          Upload dataset
        </Button>
      </div>

      <Suspense fallback={<div className="h-[92px] animate-pulse rounded-md bg-muted" />}>
        <Stats />
      </Suspense>

      <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        {/* Empty state */}
        <section style={{ animationDelay: "250ms" }} className="flex animate-fade-up flex-col rounded-md border border-border bg-card shadow-card">
          <div className="border-b border-border px-5 py-3.5">
            <h2 className="text-base font-semibold text-foreground">Datasets</h2>
          </div>
          <div className="flex flex-1 flex-col items-center justify-center px-6 py-14 text-center">
            <IconTile icon={FileSpreadsheetIcon} tone="primary" className="size-14 [&_svg]:size-7" />
            <h3 className="mt-5 text-base font-semibold text-foreground">No datasets yet</h3>
            <p className="mt-1.5 max-w-sm text-sm text-muted-foreground">
              Upload a CSV, Excel or JSON file and Darshak will analyze it in seconds.
            </p>
            <Button className="mt-5" disabled>
              <UploadCloudIcon />
              Upload dataset
            </Button>
            <p className="mt-2 text-xs text-muted-foreground">Uploads are coming in the next update.</p>
          </div>
        </section>

        {/* Getting started */}
        <section style={{ animationDelay: "350ms" }} className="animate-fade-up rounded-md border border-border bg-card shadow-card">
          <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
            <h2 className="text-base font-semibold text-foreground">Getting started</h2>
            <span className="rounded-md bg-accent px-2 py-0.5 text-xs font-medium text-accent-foreground">
              0 / {steps.length}
            </span>
          </div>
          <ol className="flex flex-col divide-y divide-border">
            {steps.map((step) => (
              <li key={step.title} className="flex gap-3 px-5 py-3.5">
                <CircleIcon className="mt-0.5 size-4 shrink-0 text-border" />
                <div>
                  <p className="text-sm font-medium text-foreground">{step.title}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">{step.description}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </div>
  );
}

async function Greeting() {
  const user = await getCurrentUser();
  const firstName = user.name.split(/\s+/)[0];
  return (
    <h1 className="text-xl font-bold tracking-tight text-foreground">
      <TypeOnce text={`Welcome back, ${firstName}`} speed={40} />
    </h1>
  );
}

async function Stats() {
  const [workspace] = await getWorkspaces();
  let members = 0;
  if (workspace) {
    const supabase = await createClient();
    const { count } = await supabase
      .from("members")
      .select("*", { count: "exact", head: true })
      .eq("org_id", workspace.id);
    members = count ?? 0;
  }

  const stats: { label: string; value: number; icon: typeof DatabaseIcon; tone: IconTone }[] = [
    { label: "Datasets", value: 0, icon: DatabaseIcon, tone: "primary" },
    { label: "Dashboards", value: 0, icon: LayoutDashboardIcon, tone: "secondary" },
    { label: "AI questions", value: 0, icon: MessagesSquareIcon, tone: "info" },
    { label: "Members", value: members, icon: UsersIcon, tone: "teal" },
  ];

  return (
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
  );
}

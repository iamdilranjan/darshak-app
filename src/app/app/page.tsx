import {
  FileSpreadsheetIcon,
  LayoutDashboardIcon,
  MessagesSquareIcon,
  UploadCloudIcon,
  UsersIcon,
  WandSparklesIcon,
} from "lucide-react";
import { Suspense } from "react";

import { Button } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/auth";

export const metadata = { title: "Overview — Darshak" };

const steps = [
  {
    icon: UploadCloudIcon,
    title: "Upload a dataset",
    description: "Add a CSV, Excel or JSON file to your workspace.",
  },
  {
    icon: WandSparklesIcon,
    title: "Review AI insights",
    description: "See trends, outliers and key metrics found automatically.",
  },
  {
    icon: LayoutDashboardIcon,
    title: "Build a dashboard",
    description: "Arrange charts and metrics the way your team needs them.",
  },
  {
    icon: MessagesSquareIcon,
    title: "Ask a question",
    description: "Chat with your data in plain English.",
  },
  {
    icon: UsersIcon,
    title: "Invite your team",
    description: "Share the workspace with colleagues and set roles.",
  },
];

export default function OverviewPage() {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-8 sm:px-8 sm:py-10">
      <div className="flex flex-col gap-1">
        <Suspense fallback={<div className="h-8 w-64 animate-pulse rounded-md bg-muted" />}>
          <Greeting />
        </Suspense>
        <p className="text-sm text-muted-foreground">Here&apos;s what&apos;s happening in your workspace.</p>
      </div>

      {/* Empty state */}
      <section className="relative overflow-hidden rounded-2xl border border-dashed border-border bg-card">
        <div className="bg-grid pointer-events-none absolute inset-0 opacity-50 [mask-image:radial-gradient(ellipse_at_center,black,transparent_70%)]" />
        <div className="relative flex flex-col items-center px-6 py-16 text-center">
          <span className="flex size-14 items-center justify-center rounded-2xl border border-primary/15 bg-primary/10 text-primary">
            <FileSpreadsheetIcon className="size-7" />
          </span>
          <h2 className="mt-6 text-lg font-semibold">Upload your first dataset</h2>
          <p className="mt-2 max-w-md text-sm text-muted-foreground">
            Start with a CSV, Excel or JSON file. Darshak will analyze it and surface insights in seconds.
          </p>
          <Button className="mt-6" size="lg" disabled>
            <UploadCloudIcon />
            Upload dataset
          </Button>
          <p className="mt-3 text-xs text-muted-foreground">Uploads are coming in the next update.</p>
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-sm font-medium">Getting started</h2>
        <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {steps.map((step, i) => (
            <li key={step.title} className="flex flex-col gap-3 rounded-xl border border-border/60 bg-card p-4">
              <div className="flex items-center justify-between">
                <span className="flex size-8 items-center justify-center rounded-md bg-primary/10 text-primary">
                  <step.icon className="size-4" />
                </span>
                <span className="font-mono text-xs text-muted-foreground">0{i + 1}</span>
              </div>
              <div>
                <h3 className="text-sm font-medium">{step.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{step.description}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}

async function Greeting() {
  const user = await getCurrentUser();
  const firstName = user.name.split(/\s+/)[0];
  return <h1 className="text-2xl font-semibold tracking-tight">Welcome back, {firstName}</h1>;
}

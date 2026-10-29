import { ChevronLeftIcon } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { DashboardBuilder } from "@/components/dashboards/dashboard-builder";
import { getDashboard, listDatasetOptions } from "@/lib/dashboards/queries";

export default function DashboardPage({ params }: PageProps<"/app/dashboards/[id]">) {
  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-4 p-4 sm:p-6">
      <Link
        href="/app/dashboards"
        className="flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-primary"
      >
        <ChevronLeftIcon className="size-4" />
        Dashboards
      </Link>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-md bg-muted" />}>
        <DashboardContent params={params} />
      </Suspense>
    </div>
  );
}

export async function generateMetadata({ params }: PageProps<"/app/dashboards/[id]">) {
  const { id } = await params;
  const dashboard = await getDashboard(id);
  return { title: dashboard ? `${dashboard.name} — Darshak` : "Dashboard — Darshak" };
}

async function DashboardContent({ params }: Pick<PageProps<"/app/dashboards/[id]">, "params">) {
  const { id } = await params;
  const dashboard = await getDashboard(id);
  if (!dashboard) notFound();
  const datasets = await listDatasetOptions(dashboard.orgId);

  return <DashboardBuilder key={dashboard.id} dashboard={dashboard} datasets={datasets} />;
}

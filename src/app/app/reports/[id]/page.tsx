import { notFound } from "next/navigation";
import { Suspense } from "react";

import { Bone, ChartCardSkeleton, Loading, StatTilesSkeleton } from "@/components/app/skeletons";
import { DataDetails } from "@/components/report/data-details";
import { EmailUpdates } from "@/components/report/email-updates";
import { ReportView } from "@/components/report/report-view";
import { getAiConfig } from "@/lib/ai/key";
import { getCurrentUser, getWorkspaces } from "@/lib/auth";
import { suggestQuestions } from "@/lib/ai/prompt";
import { getReport, listReports } from "@/lib/reports/queries";
import { createClient } from "@/lib/supabase/server";
import { getTeam } from "@/lib/workspace";

export default function ReportPage({ params }: PageProps<"/app/reports/[id]">) {
  return (
    <Suspense fallback={<ReportSkeleton />}>
      <ReportContent params={params} />
    </Suspense>
  );
}

export async function generateMetadata({ params }: PageProps<"/app/reports/[id]">) {
  const { id } = await params;
  const report = await getReport(id);
  return { title: report ? `${report.dataset.name} — Darshak` : "Report — Darshak" };
}

async function ReportContent({ params }: Pick<PageProps<"/app/reports/[id]">, "params">) {
  const { id } = await params;
  const report = await getReport(id);
  if (!report) notFound();
  const [reports, ai, user, workspaces] = await Promise.all([
    listReports(report.dataset.orgId),
    createClient().then((supabase) => getAiConfig(supabase, report.dataset.orgId)),
    getCurrentUser(),
    getWorkspaces(),
  ]);
  const team = await getTeam(report.dataset.orgId);
  // What this person may do here (the database enforces the same rules).
  const role = workspaces.find((w) => w.id === report.dataset.orgId)?.role ?? "member";
  const canManage = role === "owner" || role === "admin";
  const canEdit = role !== "viewer";
  const canDelete = canManage || report.dataset.createdBy === user.id;

  return (
    <ReportView
      // Keyed by report only: new data from a sync flows in without resetting filters or chat.
      key={report.dataset.id}
      report={report}
      reports={reports.map((r) => ({ id: r.id, name: r.name }))}
      aiReady={ai !== null}
      permissions={{ canManage, canEdit, canDelete, userId: user.id }}
      team={team.map((m) => ({ id: m.userId, name: m.name }))}
      suggestions={suggestQuestions(report.dataset.analysis, report.dataset.columns)}
      dataSection={
        <DataDetails
          dataset={report.dataset}
          emailUpdates={
            canEdit && report.dataset.source.kind === "upload" ? (
              <EmailUpdates datasetId={report.dataset.id} token={report.dataset.inboundToken} domain={process.env.INBOUND_EMAIL_DOMAIN || null} />
            ) : undefined
          }
        />
      }
    />
  );
}

function ReportSkeleton() {
  return (
    <div className="mx-auto flex w-full max-w-[1600px] flex-col gap-4 p-4 sm:p-6 lg:px-8">
      <Loading>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Bone className="size-10 rounded-md" />
            <div className="flex flex-col gap-2">
              <Bone className="h-5 w-56" />
              <Bone className="h-3 w-40" />
            </div>
          </div>
          <div className="flex gap-2">
            <Bone className="h-9 w-24 rounded-md" />
            <Bone className="h-9 w-24 rounded-md" />
          </div>
        </div>
        <Bone className="h-11 w-full rounded-md" />
        <StatTilesSkeleton />
        <Bone className="h-32 w-full rounded-md" />
        <div className="grid gap-4 lg:grid-cols-2">
          <ChartCardSkeleton />
          <ChartCardSkeleton />
        </div>
      </Loading>
    </div>
  );
}

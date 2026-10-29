import { FileBarChart2Icon, UploadCloudIcon } from "lucide-react";
import { Suspense } from "react";

import { EmptyState, PageHeader } from "@/components/app/page-header";
import { AddDataButton } from "@/components/connectors/add-data-button";
import { ReportsGrid } from "@/components/home/reports-grid";
import { canEdit, getCurrentWorkspace } from "@/lib/auth";
import { listReports } from "@/lib/reports/queries";

export const metadata = { title: "Reports — Darshak" };

export default function ReportsPage() {
  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 p-4 sm:p-6">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-md bg-muted" />}>
        <Reports />
      </Suspense>
    </div>
  );
}

async function Reports() {
  const workspace = await getCurrentWorkspace();
  const reports = await listReports(workspace.id);
  const editor = canEdit(workspace.role);

  return (
    <>
      <PageHeader
        icon={FileBarChart2Icon}
        tone="teal"
        title="Reports"
        description="Every file, Google Sheet and database you've added. Open one to see its summary, KPIs, charts and AI."
        action={editor ? <AddDataButton orgId={workspace.id} /> : undefined}
      />
      {reports.length === 0 ? (
        <EmptyState
          icon={UploadCloudIcon}
          title="No reports yet"
          text={editor ? "Add a file, Google Sheet or database and Darshak builds the report for you." : "Reports your team adds will show up here."}
          action={editor ? <AddDataButton orgId={workspace.id} /> : undefined}
        />
      ) : (
        <ReportsGrid reports={reports} />
      )}
    </>
  );
}

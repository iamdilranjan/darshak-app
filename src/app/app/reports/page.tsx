import { FileBarChart2Icon, UploadCloudIcon } from "lucide-react";
import { Suspense } from "react";

import { EmptyState, PageHeader, pageClass } from "@/components/app/page-header";
import { CardGridSkeleton, Loading, PageHeaderSkeleton } from "@/components/app/skeletons";
import { AddDataButton } from "@/components/connectors/add-data-button";
import { ReportsGrid } from "@/components/home/reports-grid";
import { canEdit, getCurrentWorkspace } from "@/lib/auth";
import { listReports } from "@/lib/reports/queries";

export const metadata = { title: "Reports — Darshak" };

export default function ReportsPage() {
  return (
    <div className={pageClass}>
      <Suspense fallback={<Loading><PageHeaderSkeleton /><CardGridSkeleton /></Loading>}>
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

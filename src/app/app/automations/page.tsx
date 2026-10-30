import { MailWarningIcon, WorkflowIcon } from "lucide-react";
import { Suspense } from "react";

import { PageHeader, pageClass } from "@/components/app/page-header";
import { Bone, ListSkeleton, Loading, PageHeaderSkeleton } from "@/components/app/skeletons";
import { type ReportChoice } from "@/components/automations/automation-dialog";
import { AutomationsBoard, type AutomationItem } from "@/components/automations/automations-board";
import { canEdit, getCurrentUser, getCurrentWorkspace, isManager } from "@/lib/auth";
import type { AlertCondition, AutomationKind, Schedule } from "@/lib/automations/rules";
import type { Analysis } from "@/lib/datasets/analyze";
import type { ColumnInfo } from "@/lib/datasets/parse";
import { emailConfigured } from "@/lib/email/send";
import { createClient } from "@/lib/supabase/server";
import { getTeam } from "@/lib/workspace";

export const metadata = { title: "Automations — Darshak" };

export default function AutomationsPage({ searchParams }: PageProps<"/app/automations">) {
  return (
    <div className={pageClass}>
      <Suspense fallback={<Loading><PageHeaderSkeleton /><Bone className="h-10 w-full rounded-md" /><ListSkeleton rows={3} /></Loading>}>
        <Automations searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Automations({ searchParams }: Pick<PageProps<"/app/automations">, "searchParams">) {
  const [{ new: startWith }, user, workspace] = await Promise.all([searchParams, getCurrentUser(), getCurrentWorkspace()]);
  const supabase = await createClient();
  const [{ data: datasets }, { data: rows }, team] = await Promise.all([
    supabase.from("datasets").select("id, name, columns, analysis").eq("org_id", workspace.id).order("created_at", { ascending: false }),
    supabase.from("automations").select("*").eq("org_id", workspace.id).order("created_at", { ascending: false }),
    getTeam(workspace.id),
  ]);

  const reports: ReportChoice[] = (datasets ?? []).map((d) => ({
    id: d.id,
    name: d.name,
    numbers: (d.columns as unknown as ColumnInfo[]).filter((c) => c.type === "number" || c.type === "integer").map((c) => c.name),
    hasDate: Boolean((d.analysis as unknown as Analysis | null)?.dateColumn),
  }));
  const nameOf = new Map(reports.map((r) => [r.id, r.name]));
  const items: AutomationItem[] = (rows ?? []).map((a) => ({
    id: a.id,
    datasetId: a.dataset_id,
    reportName: nameOf.get(a.dataset_id) ?? "Deleted report",
    name: a.name,
    kind: a.kind as AutomationKind,
    schedule: a.schedule as unknown as Schedule,
    condition: (a.condition as unknown as AlertCondition) ?? { measure: { field: null, agg: "count" }, period: "day", op: "below", value: 0 },
    aiSummary: Boolean((a.options as { ai_summary?: boolean } | null)?.ai_summary),
    recipients: a.recipients,
    enabled: a.enabled,
    nextRunAt: a.next_run_at,
    lastRunAt: a.last_run_at,
    lastStatus: a.last_status,
    mine: a.created_by === user.id,
  }));

  return (
    <>
      <PageHeader
        icon={WorkflowIcon}
        title="Automations"
        description="Get a report's summary by email on a schedule, or an alert when a number crosses a line."
      />
      {!emailConfigured() && isManager(workspace.role) && (
        <p className="flex items-start gap-2 rounded-md bg-[#FFF6E6] px-3 py-2 text-sm text-[#8A5700]">
          <MailWarningIcon className="mt-0.5 size-4 shrink-0" />
          Email sending isn&apos;t set up on the server yet (SMTP or Resend settings). You can create automations now; they start sending once it&apos;s added.
        </p>
      )}
      <AutomationsBoard
        orgId={workspace.id}
        reports={reports}
        people={team.map((m) => ({ email: m.email, name: m.name }))}
        me={user.email}
        items={items}
        canEdit={canEdit(workspace.role)}
        canManage={isManager(workspace.role)}
        startWith={typeof startWith === "string" ? startWith : undefined}
      />
    </>
  );
}

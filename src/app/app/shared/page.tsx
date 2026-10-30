import { ExternalLinkIcon, Link2Icon, Link2OffIcon } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

import { revokeShare } from "@/app/app/actions";
import { ActionButton, CopyButton } from "@/components/app/action-button";
import { cardClass, EmptyState, PageHeader, pageClass } from "@/components/app/page-header";
import { ListSkeleton, Loading, PageHeaderSkeleton } from "@/components/app/skeletons";
import { Button } from "@/components/ui/button";
import { canEdit, getCurrentWorkspace } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getTeam } from "@/lib/workspace";

export const metadata = { title: "Shared links — Darshak" };

const day = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

export default function SharedPage() {
  return (
    <div className={pageClass}>
      <Suspense fallback={<Loading><PageHeaderSkeleton action={false} /><ListSkeleton rows={4} /></Loading>}>
        <Shared />
      </Suspense>
    </div>
  );
}

async function Shared() {
  const workspace = await getCurrentWorkspace();
  const supabase = await createClient();
  const [{ data: shares }, team] = await Promise.all([
    supabase
      .from("report_shares")
      .select("id, token, dataset_id, created_by, created_at, expires_at, datasets(name)")
      .eq("org_id", workspace.id)
      .order("created_at", { ascending: false }),
    getTeam(workspace.id),
  ]);
  const people = new Map(team.map((m) => [m.userId, m.name]));
  const now = currentTime();
  const rows = (shares ?? []).map((s) => ({ ...s, expired: s.expires_at ? Date.parse(s.expires_at) <= now : false }));
  const active = rows.filter((s) => !s.expired);

  return (
    <>
      <PageHeader
        icon={Link2Icon}
        title="Shared links"
        description="Read-only report links anyone can open without an account. Turn one off and it stops working at once."
      />

      {rows.length === 0 ? (
        <EmptyState
          icon={Link2Icon}
          title="Nothing shared yet"
          text="Open a report and press Share to create a read-only link. It shows the KPIs and charts, never the raw data file."
        />
      ) : (
        <section className="flex flex-col gap-3">
          <h2 className="text-sm font-semibold text-foreground">
            {active.length} active · {rows.length - active.length} expired
          </h2>
          <ul className={`${cardClass} divide-y divide-border`}>
            {rows.map((s) => (
              <li key={s.id} className="flex flex-wrap items-center gap-3 p-3">
                <div className="min-w-0 flex-1">
                  <Link href={`/app/reports/${s.dataset_id}`} className="block truncate text-sm font-medium text-foreground hover:text-primary">
                    {s.datasets?.name ?? "Deleted report"}
                  </Link>
                  <p className="text-xs text-muted-foreground">
                    Shared {day(s.created_at)}
                    {s.created_by && people.get(s.created_by) ? ` by ${people.get(s.created_by)}` : ""} ·{" "}
                    {s.expired ? (
                      <span className="text-destructive">Expired</span>
                    ) : s.expires_at ? (
                      `Expires ${day(s.expires_at)}`
                    ) : (
                      "Never expires"
                    )}
                  </p>
                </div>
                {!s.expired && (
                  <>
                    <CopyButton text={`/share/${s.token}`} />
                    <Button variant="ghost" size="sm" render={<a href={`/share/${s.token}`} target="_blank" rel="noreferrer" />}>
                      <ExternalLinkIcon />
                      Open
                    </Button>
                  </>
                )}
                {canEdit(workspace.role) && (
                <ActionButton
                  variant="ghost"
                  size="sm"
                  run={revokeShare.bind(null, s.id)}
                  confirm={{
                    title: s.expired ? "Remove this expired link?" : "Turn off this link?",
                    text: "Anyone with the link will no longer be able to open the report. You can always share again.",
                    action: s.expired ? "Remove" : "Turn off link",
                  }}
                >
                  <Link2OffIcon />
                  {s.expired ? "Remove" : "Turn off"}
                </ActionButton>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

// Request time (these pages render per request).
function currentTime() {
  return Date.now();
}

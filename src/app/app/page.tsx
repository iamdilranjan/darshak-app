import {
  CheckCircle2Icon,
  CircleIcon,
  FileSpreadsheetIcon,
  Link2Icon,
  MessagesSquareIcon,
  PlugZapIcon,
  Rows3Icon,
  TrendingUpIcon,
  UploadCloudIcon,
  UsersIcon,
} from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

import { pageClass } from "@/components/app/page-header";
import { Meter } from "@/components/app/meter";
import { UserAvatar } from "@/components/app/user-menu";
import { AddDataButton } from "@/components/connectors/add-data-button";
import { ActivityChart } from "@/components/home/activity-chart";
import { ReportsGrid } from "@/components/home/reports-grid";
import { WorkspaceAsk } from "@/components/home/workspace-ask";
import { IconTile, type IconTone } from "@/components/icon-tile";
import { TypeOnce } from "@/components/motion/type-once";
import { Button } from "@/components/ui/button";
import { getAiConfig } from "@/lib/ai/key";
import { canEdit, getCurrentUser, getCurrentWorkspace, isManager } from "@/lib/auth";
import { planOf } from "@/lib/plans";
import { listReports } from "@/lib/reports/queries";
import { createClient } from "@/lib/supabase/server";
import { getTeam, getWorkspaceStats } from "@/lib/workspace";

export const metadata = { title: "Home — Darshak" };

const compact = (n: number) =>
  n >= 1e7 ? `${(n / 1e7).toFixed(1)} Cr` : n >= 1e5 ? `${(n / 1e5).toFixed(1)} L` : n.toLocaleString("en-IN");

export default function HomePage() {
  return (
    <div className={pageClass}>
      <Suspense fallback={<HomeSkeleton />}>
        <Home />
      </Suspense>
    </div>
  );
}

async function Home() {
  const [user, workspace] = await Promise.all([getCurrentUser(), getCurrentWorkspace()]);
  const supabase = await createClient();
  const [reports, stats, team, ai, { data: chats }] = await Promise.all([
    listReports(workspace.id),
    getWorkspaceStats(workspace.id),
    getTeam(workspace.id),
    getAiConfig(supabase, workspace.id),
    // This person's own chats across all reports (chats are private).
    supabase
      .from("chats")
      .select("id, title")
      .eq("org_id", workspace.id)
      .eq("user_id", user.id)
      .is("dataset_id", null)
      .order("updated_at", { ascending: false })
      .limit(30),
  ]);
  const plan = planOf(workspace.plan);
  const firstName = user.name.split(/\s+/)[0];
  const canManage = isManager(workspace.role);
  const editor = canEdit(workspace.role);

  const tiles: { label: string; value: string; note: string; icon: typeof UsersIcon; tone: IconTone; href?: string }[] = [
    { label: "Reports", value: compact(stats.reports), note: `${stats.charts} charts`, icon: FileSpreadsheetIcon, tone: "neutral", href: "/app/reports" },
    { label: "Rows analysed", value: compact(stats.rows), note: "across all reports", icon: Rows3Icon, tone: "neutral" },
    { label: "Live sources", value: compact(stats.live), note: `${stats.connections} saved connections`, icon: PlugZapIcon, tone: "neutral", href: "/app/connections" },
    { label: "Team", value: compact(stats.members), note: stats.invites ? `${stats.invites} invite pending` : "people in workspace", icon: UsersIcon, tone: "neutral", href: "/app/team" },
    { label: "AI answers", value: compact(stats.aiMonth), note: `this month · ${stats.chats} chats`, icon: MessagesSquareIcon, tone: "neutral" },
    { label: "Shared links", value: compact(stats.shares), note: "active", icon: Link2Icon, tone: "neutral", href: "/app/shared" },
  ];

  const steps = [
    ...(editor ? [{ done: stats.reports > 0, label: "Add your first data", href: null }] : []),
    { done: stats.aiMonth > 0 || stats.chats > 0, label: "Ask Darshak a question about it", href: reports[0] ? `/app/reports/${reports[0].id}` : null },
    ...(canManage
      ? [
          { done: ai !== null, label: "Set up AI (add a Groq key)", href: "/app/settings#ai" },
          { done: stats.members + stats.invites > 1, label: "Invite a teammate", href: "/app/team" },
        ]
      : []),
  ];
  const showSetup = steps.some((s) => !s.done);

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-muted-foreground">{workspace.name}</p>
          <h1 className="text-xl font-bold tracking-tight text-foreground">
            <TypeOnce text={`Welcome back, ${firstName}`} speed={40} />
          </h1>
        </div>
        <div className="flex items-center gap-2">
          {reports.length > 0 && (
            <WorkspaceAsk
              orgId={workspace.id}
              workspaceName={workspace.name}
              chats={chats ?? []}
              aiReady={ai !== null}
              canSetUpAi={canManage}
            />
          )}
          {editor && <AddDataButton orgId={workspace.id} />}
        </div>
      </div>


      {/* Workspace at a glance */}
      <section aria-label="Workspace overview" className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {tiles.map((t) => {
          const body = (
            <>
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-muted-foreground">{t.label}</span>
                <IconTile icon={t.icon} tone={t.tone} size="sm" />
              </div>
              <p className="text-2xl font-bold tracking-tight text-foreground tabular-nums">{t.value}</p>
              <p className="truncate text-[11px] text-muted-foreground">{t.note}</p>
            </>
          );
          const cls = "flex flex-col gap-1.5 rounded-md border border-border bg-card p-3.5 shadow-card";
          return t.href ? (
            <Link key={t.label} href={t.href} className={`${cls} transition-shadow hover:shadow-card-lg`}>
              {body}
            </Link>
          ) : (
            <div key={t.label} className={cls}>
              {body}
            </div>
          );
        })}
      </section>

      <div className="grid gap-4 lg:grid-cols-3">
        {/* Activity */}
        <section className="flex flex-col gap-4 rounded-md border border-border bg-card p-4 shadow-card lg:col-span-2">
          <div className="flex items-center gap-2">
            <TrendingUpIcon className="size-4 text-primary" />
            <h2 className="text-sm font-semibold text-foreground">Activity · last 14 days</h2>
          </div>
          <div className="grid gap-6 sm:grid-cols-2">
            <ActivityChart data={stats.aiByDay} label="AI answers" color="var(--chart-1)" />
            <ActivityChart data={stats.reportsByDay} label="Reports added" color="var(--chart-2)" />
          </div>
        </section>

        {/* Plan usage or setup checklist */}
        {showSetup ? (
          <section className="flex flex-col gap-3 rounded-md border border-border bg-card p-4 shadow-card">
            <div>
              <h2 className="text-sm font-semibold text-foreground">Get set up</h2>
              <p className="text-xs text-muted-foreground">
                {steps.filter((s) => s.done).length} of {steps.length} done
              </p>
            </div>
            <ol className="flex flex-col gap-1">
              {steps.map((s) => {
                const icon = s.done ? (
                  <CheckCircle2Icon className="size-4 shrink-0 text-[#157F12]" />
                ) : (
                  <CircleIcon className="size-4 shrink-0 text-muted-foreground" />
                );
                const text = <span className={s.done ? "text-muted-foreground line-through" : "text-foreground"}>{s.label}</span>;
                return (
                  <li key={s.label}>
                    {s.href && !s.done ? (
                      <Link href={s.href} className="flex items-center gap-2.5 rounded-md px-2 py-1.5 text-sm hover:bg-muted">
                        {icon}
                        {text}
                      </Link>
                    ) : (
                      <span className="flex items-center gap-2.5 px-2 py-1.5 text-sm">
                        {icon}
                        {text}
                      </span>
                    )}
                  </li>
                );
              })}
            </ol>
            <PlanUsage plan={plan} stats={stats} owner={workspace.role === "owner"} />
          </section>
        ) : (
          <section className="flex flex-col gap-3 rounded-md border border-border bg-card p-4 shadow-card">
            <PlanUsage plan={plan} stats={stats} owner={workspace.role === "owner"} />
          </section>
        )}
      </div>

      {/* Team */}
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border bg-card p-4 shadow-card">
        <div className="flex items-center gap-3">
          <div className="flex -space-x-2">
            {team.slice(0, 6).map((m) => (
              <span key={m.userId} title={`${m.name} · ${m.role}`} className="rounded-full ring-2 ring-card">
                <UserAvatar name={m.name} avatarUrl={m.avatarUrl} />
              </span>
            ))}
          </div>
          <div>
            <p className="text-sm font-semibold text-foreground">
              {team.length === 1 ? "Just you so far" : `${team.length} people in ${workspace.name}`}
            </p>
            <p className="text-xs text-muted-foreground">Everyone here sees the same reports. Chats stay private to each person.</p>
          </div>
        </div>
        <Button variant="outline" render={<Link href="/app/team" />}>
          <UsersIcon />
          {canManage ? "Invite people" : "View team"}
        </Button>
      </section>

      {reports.length === 0 ? (
        <section className="flex flex-col items-center rounded-md border-2 border-dashed border-border bg-card px-6 py-14 text-center shadow-card">
          <IconTile icon={UploadCloudIcon} tone="primary" className="size-16 [&_svg]:size-8" />
          <h2 className="mt-5 text-lg font-semibold text-foreground">Add your first data</h2>
          <p className="mt-1.5 max-w-md text-sm text-muted-foreground">
            Upload a CSV, Excel or JSON file, or connect a Google Sheet or database. You&apos;ll get an instant report you can filter,
            customize and ask questions about.
          </p>
          {editor && (
            <div className="mt-6">
              <AddDataButton
                orgId={workspace.id}
                trigger={
                  <Button size="lg" className="h-11 px-6">
                    <UploadCloudIcon />
                    Add data
                  </Button>
                }
              />
            </div>
          )}
        </section>
      ) : (
        <ReportsGrid
          reports={reports.slice(0, 6)}
          title="Recent reports"
          total={reports.length}
          search={false}
          action={
            <Link href="/app/reports" className="text-sm font-medium text-primary hover:underline">
              View all reports
            </Link>
          }
        />
      )}
    </>
  );
}

function PlanUsage({
  plan,
  stats,
  owner,
}: {
  plan: ReturnType<typeof planOf>;
  stats: Awaited<ReturnType<typeof getWorkspaceStats>>;
  owner: boolean;
}) {
  return (
    <div className="flex flex-col gap-2.5 border-t border-border pt-3 first:border-0 first:pt-0">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-foreground">{plan.name} plan usage</h2>
        <Link href="/app/billing" className="text-xs font-medium text-primary hover:underline">
          {plan.id !== "business" && owner ? "Upgrade" : "View plan"}
        </Link>
      </div>
      <Meter label="Reports" used={stats.reports} limit={plan.limits.reports} />
      <Meter label="People (incl. invites)" used={stats.members + stats.invites} limit={plan.limits.members} />
      <Meter label="AI answers today" used={stats.aiToday} limit={plan.limits.aiDaily} />
    </div>
  );
}

function HomeSkeleton() {
  return (
    <>
      <div className="h-12 w-80 animate-pulse rounded-md bg-muted" />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="h-24 animate-pulse rounded-md bg-muted" />
        ))}
      </div>
      <div className="h-56 animate-pulse rounded-md bg-muted" />
    </>
  );
}

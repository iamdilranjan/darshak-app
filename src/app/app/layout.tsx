import { SparklesIcon } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

import { AppNav } from "@/components/app/app-nav";
import { Meter } from "@/components/app/meter";
import { MobileNav } from "@/components/app/mobile-nav";
import { UserAvatar, UserMenu } from "@/components/app/user-menu";
import { Bone } from "@/components/app/skeletons";
import { WorkspaceSwitcher } from "@/components/app/workspace-switcher";
import { Logo } from "@/components/brand/logo";
import { getCurrentUser, getCurrentWorkspace, getWorkspaces } from "@/lib/auth";
import { planOf } from "@/lib/plans";
import { getWorkspaceStats } from "@/lib/workspace";

export default function AppLayout({ children }: LayoutProps<"/app">) {
  return (
    <div className="flex min-h-svh flex-1">
      <aside className="sticky top-0 hidden h-svh w-64 shrink-0 flex-col border-r border-sidebar-border bg-sidebar lg:flex print:hidden">
        <div className="flex h-14 items-center border-b border-sidebar-border px-4">
          <Logo href="/app" />
        </div>
        <Suspense fallback={<SidebarSkeleton />}>
          <SidebarBody />
        </Suspense>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-border bg-card px-4 lg:px-6 print:hidden">
          <Suspense fallback={<div className="size-9 lg:hidden" />}>
            <MobileNav>
              <Suspense fallback={<SidebarSkeleton />}>
                <SidebarBody />
              </Suspense>
            </MobileNav>
          </Suspense>
          <div className="lg:hidden">
            <Logo href="/app" />
          </div>
          <div className="ml-auto flex items-center gap-3">
            <Suspense fallback={<Bone className="size-8 rounded-full" />}>
              <HeaderRight />
            </Suspense>
          </div>
        </header>
        <main className="flex-1">{children}</main>
      </div>
    </div>
  );
}

async function SidebarBody() {
  const [workspaces, workspace, user] = await Promise.all([getWorkspaces(), getCurrentWorkspace(), getCurrentUser()]);
  const stats = await getWorkspaceStats(workspace.id);
  const plan = planOf(workspace.plan);

  return (
    <>
      <div className="p-3">
        <WorkspaceSwitcher workspaces={workspaces} currentId={workspace.id} />
      </div>
      <div className="flex-1 overflow-y-auto px-3 py-2">
        <AppNav reportCount={stats.reports} />
      </div>
      <div className="mx-3 mb-3 flex flex-col gap-2.5 rounded-md border border-sidebar-border bg-background p-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-foreground">{plan.name} plan</span>
          {plan.id !== "business" && workspace.role === "owner" && (
            <Link href="/app/billing" className="flex items-center gap-1 text-xs font-medium text-primary hover:underline">
              <SparklesIcon className="size-3" />
              Upgrade
            </Link>
          )}
        </div>
        <Meter label="Reports" used={stats.reports} limit={plan.limits.reports} />
        <Meter label="AI answers today" used={stats.aiToday} limit={plan.limits.aiDaily} />
      </div>
      <div className="border-t border-sidebar-border p-2">
        <UserMenu name={user.name} email={user.email} avatarUrl={user.avatarUrl} />
      </div>
    </>
  );
}

async function HeaderRight() {
  const [user, workspace] = await Promise.all([getCurrentUser(), getCurrentWorkspace()]);
  const plan = planOf(workspace.plan);
  return (
    <>
      <Link
        href="/app/billing"
        className="hidden items-center gap-2 text-xs text-muted-foreground hover:text-foreground sm:flex"
      >
        <span>{plan.name} plan</span>
        {plan.id === "free" && <span className="font-medium text-primary">Upgrade</span>}
      </Link>
      <span aria-hidden="true" className="hidden h-5 w-px bg-border sm:block" />
      <div className="flex items-center gap-2">
        <UserAvatar name={user.name} avatarUrl={user.avatarUrl} />
        <span className="hidden max-w-40 truncate text-sm font-medium text-foreground md:block">{user.name}</span>
      </div>
    </>
  );
}

function SidebarSkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-1 flex-col gap-5 p-3">
      <Bone className="h-11 w-full rounded-md" />
      <div className="flex flex-col gap-1">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="flex items-center gap-3 px-2 py-2">
            <Bone className="size-4" />
            <Bone className="h-3.5" style={{ width: `${[60, 72, 54, 80, 48, 66][i]}%` }} />
          </div>
        ))}
      </div>
      <Bone className="mt-auto h-20 w-full rounded-md" />
    </div>
  );
}

import { Suspense } from "react";

import { AppNav } from "@/components/app/app-nav";
import { MobileNav } from "@/components/app/mobile-nav";
import { UserAvatar, UserMenu } from "@/components/app/user-menu";
import { Logo } from "@/components/brand/logo";
import { getCurrentUser, getWorkspaces } from "@/lib/auth";

export default function AppLayout({ children }: LayoutProps<"/app">) {
  return (
    <div className="flex min-h-svh flex-1">
      <aside className="sticky top-0 hidden h-svh w-64 shrink-0 flex-col border-r border-sidebar-border bg-sidebar lg:flex">
        <div className="flex h-16 items-center px-5">
          <Logo href="/app" />
        </div>
        <div className="px-3">
          <Suspense fallback={<div className="h-14 animate-pulse rounded-lg bg-muted" />}>
            <WorkspaceCard />
          </Suspense>
        </div>
        <div className="mt-6 flex-1 px-3">
          <p className="px-3 pb-2 text-xs font-medium text-muted-foreground">Workspace</p>
          <AppNav />
        </div>
        <div className="border-t border-sidebar-border p-3">
          <Suspense fallback={<div className="h-12 animate-pulse rounded-md bg-muted" />}>
            <SidebarUser />
          </Suspense>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-border/60 bg-background/80 px-4 backdrop-blur-lg lg:hidden">
          <MobileNav />
          <Logo href="/app" />
          <div className="ml-auto">
            <Suspense fallback={<div className="size-8 animate-pulse rounded-md bg-muted" />}>
              <HeaderAvatar />
            </Suspense>
          </div>
        </header>
        <main className="flex-1">{children}</main>
      </div>
    </div>
  );
}

async function WorkspaceCard() {
  const [workspace] = await getWorkspaces();
  if (!workspace) return null;

  return (
    <div className="flex items-center gap-3 rounded-lg border border-sidebar-border bg-background p-3">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-gradient-to-br from-primary to-chart-5 text-sm font-semibold text-primary-foreground">
        {workspace.name[0]?.toUpperCase()}
      </span>
      <span className="flex min-w-0 flex-col">
        <span className="truncate text-sm font-medium">{workspace.name}</span>
        <span className="text-xs capitalize text-muted-foreground">{workspace.role} · Free plan</span>
      </span>
    </div>
  );
}

async function SidebarUser() {
  const user = await getCurrentUser();
  return <UserMenu name={user.name} email={user.email} avatarUrl={user.avatarUrl} />;
}

async function HeaderAvatar() {
  const user = await getCurrentUser();
  return <UserAvatar name={user.name} avatarUrl={user.avatarUrl} />;
}

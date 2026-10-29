import { Suspense } from "react";

import { AppNav } from "@/components/app/app-nav";
import { MobileNav } from "@/components/app/mobile-nav";
import { UserAvatar, UserMenu } from "@/components/app/user-menu";
import { Logo } from "@/components/brand/logo";
import { getCurrentUser, getWorkspaces } from "@/lib/auth";

export default function AppLayout({ children }: LayoutProps<"/app">) {
  return (
    <div className="flex min-h-svh flex-1">
      <aside className="sticky top-0 hidden h-svh w-60 shrink-0 flex-col border-r border-sidebar-border bg-sidebar lg:flex print:hidden">
        <div className="flex h-14 items-center border-b border-sidebar-border px-4">
          <Logo href="/app" />
        </div>
        <div className="p-3">
          <Suspense fallback={<div className="h-12 animate-pulse rounded-md bg-muted" />}>
            <WorkspaceCard />
          </Suspense>
        </div>
        <div className="flex-1 overflow-y-auto px-3 py-2">
          <Suspense fallback={<div className="h-48 animate-pulse rounded-md bg-muted" />}>
            <AppNav />
          </Suspense>
        </div>
        <div className="border-t border-sidebar-border p-2">
          <Suspense fallback={<div className="h-12 animate-pulse rounded-md bg-muted" />}>
            <SidebarUser />
          </Suspense>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-border bg-card px-4 lg:px-6 print:hidden">
          <Suspense fallback={<div className="size-9 lg:hidden" />}>
            <MobileNav />
          </Suspense>
          <div className="lg:hidden">
            <Logo href="/app" />
          </div>
          <div className="ml-auto flex items-center gap-3">
            <span className="hidden rounded-md bg-[#E8F9E8] px-2 py-1 text-xs font-medium text-[#179F14] sm:inline">
              Free plan
            </span>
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
    <div className="flex items-center gap-2.5 rounded-md border border-sidebar-border bg-background p-2">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-[#0A0C0C] text-sm font-semibold text-white">
        {workspace.name[0]?.toUpperCase()}
      </span>
      <span className="flex min-w-0 flex-col">
        <span className="truncate text-sm font-medium text-foreground">{workspace.name}</span>
        <span className="text-xs capitalize text-muted-foreground">{workspace.role}</span>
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

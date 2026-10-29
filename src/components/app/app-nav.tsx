"use client";

import {
  CreditCardIcon,
  FileBarChart2Icon,
  LayoutGridIcon,
  Link2Icon,
  PlugZapIcon,
  SettingsIcon,
  UsersIcon,
  WorkflowIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

type NavItem = { href: string; label: string; icon: typeof LayoutGridIcon };

const HOME: NavItem = { href: "/app", label: "Home", icon: LayoutGridIcon };
const REPORTS: NavItem = { href: "/app/reports", label: "Reports", icon: FileBarChart2Icon };
const MAIN: NavItem[] = [
  { href: "/app/automations", label: "Automations", icon: WorkflowIcon },
  { href: "/app/connections", label: "Connections", icon: PlugZapIcon },
  { href: "/app/shared", label: "Shared links", icon: Link2Icon },
];

const WORKSPACE: NavItem[] = [
  { href: "/app/team", label: "Team", icon: UsersIcon },
  { href: "/app/settings", label: "Settings", icon: SettingsIcon },
  { href: "/app/billing", label: "Plan & billing", icon: CreditCardIcon },
];

export function AppNav({ reportCount }: { reportCount: number }) {
  const pathname = usePathname();

  return (
    <nav className="flex flex-col gap-5">
      <Section title="Main">
        <ItemLink item={HOME} active={pathname === "/app"} />
        <ItemLink item={REPORTS} active={pathname.startsWith("/app/reports")} badge={reportCount} />
        {MAIN.map((item) => (
          <ItemLink key={item.href} item={item} active={pathname.startsWith(item.href)} />
        ))}
      </Section>

      <Section title="Workspace">
        {WORKSPACE.map((item) => (
          <ItemLink key={item.href} item={item} active={pathname.startsWith(item.href)} />
        ))}
      </Section>
    </nav>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <p className="px-2 pb-1 text-xs font-medium tracking-wide text-muted-foreground uppercase">{title}</p>
      {children}
    </div>
  );
}

function ItemLink({ item, active, badge }: { item: NavItem; active: boolean; badge?: number }) {
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "group flex items-center gap-2.5 rounded-md px-2 py-1.5 text-sm font-medium transition-colors",
        active
          ? "bg-sidebar-accent text-sidebar-accent-foreground"
          : "text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
      )}
    >
      <span
        className={cn(
          "flex size-7 items-center justify-center rounded-md transition-colors",
          active ? "bg-primary text-primary-foreground" : "bg-muted text-foreground/70 group-hover:bg-card",
        )}
      >
        <item.icon className="size-4" />
      </span>
      <span className="flex-1">{item.label}</span>
      {badge !== undefined && (
        <span className="rounded bg-muted px-1.5 text-[11px] font-medium text-muted-foreground tabular-nums">{badge}</span>
      )}
    </Link>
  );
}

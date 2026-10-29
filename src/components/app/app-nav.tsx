"use client";

import {
  DatabaseIcon,
  LayoutDashboardIcon,
  LayoutGridIcon,
  MessagesSquareIcon,
  SettingsIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

type NavItem = { href: string; label: string; icon: typeof LayoutGridIcon; soon?: boolean };

const sections: { title: string; items: NavItem[] }[] = [
  {
    title: "Main",
    items: [
      { href: "/app", label: "Overview", icon: LayoutGridIcon },
      { href: "/app/datasets", label: "Datasets", icon: DatabaseIcon },
      { href: "/app/dashboards", label: "Dashboards", icon: LayoutDashboardIcon },
      { href: "/app/chat", label: "AI Chat", icon: MessagesSquareIcon },
    ],
  },
  {
    title: "Workspace",
    items: [{ href: "/app/settings", label: "Settings", icon: SettingsIcon, soon: true }],
  },
];

export function AppNav({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();

  return (
    <nav className="flex flex-col gap-5">
      {sections.map((section) => (
        <div key={section.title} className="flex flex-col gap-1">
          <p className="px-2 pb-1 text-xs font-medium tracking-wide text-muted-foreground uppercase">
            {section.title}
          </p>
          {section.items.map((item) => {
            const active = item.href === "/app" ? pathname === "/app" : pathname.startsWith(item.href);
            const className = cn(
              "group flex items-center gap-2.5 rounded-md px-2 py-1.5 text-sm font-medium transition-colors",
              active
                ? "bg-sidebar-accent text-sidebar-accent-foreground"
                : "text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
              item.soon && "pointer-events-none",
            );

            const content = (
              <>
                <span
                  className={cn(
                    "flex size-7 items-center justify-center rounded-md transition-colors",
                    active ? "bg-primary text-primary-foreground" : "bg-muted text-foreground/70 group-hover:bg-card",
                  )}
                >
                  <item.icon className="size-4" />
                </span>
                <span className={cn(item.soon && "opacity-60")}>{item.label}</span>
                {item.soon && (
                  <span className="ml-auto rounded bg-[#FFF6E6] px-1.5 py-0.5 text-[10px] font-medium text-[#D98900]">
                    Soon
                  </span>
                )}
              </>
            );

            return item.soon ? (
              <span key={item.href} className={className} aria-disabled="true">
                {content}
              </span>
            ) : (
              <Link key={item.href} href={item.href} className={className} onClick={onNavigate}>
                {content}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}

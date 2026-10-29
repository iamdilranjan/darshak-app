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

const items = [
  { href: "/app", label: "Overview", icon: LayoutGridIcon },
  { href: "/app/datasets", label: "Datasets", icon: DatabaseIcon, soon: true },
  { href: "/app/dashboards", label: "Dashboards", icon: LayoutDashboardIcon, soon: true },
  { href: "/app/chat", label: "AI Chat", icon: MessagesSquareIcon, soon: true },
  { href: "/app/settings", label: "Settings", icon: SettingsIcon, soon: true },
];

export function AppNav({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();

  return (
    <nav className="flex flex-col gap-0.5">
      {items.map((item) => {
        const active = pathname === item.href;
        const className = cn(
          "flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors",
          active
            ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground"
            : "text-sidebar-foreground/75 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground",
          item.soon && "pointer-events-none opacity-60",
        );

        const content = (
          <>
            <item.icon className="size-4" />
            {item.label}
            {item.soon && (
              <span className="ml-auto rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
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
    </nav>
  );
}

import type { LucideIcon } from "lucide-react";

import { IconTile, type IconTone } from "@/components/icon-tile";

// The title row every workspace page starts with.
export function PageHeader({
  icon,
  tone = "primary",
  title,
  description,
  action,
}: {
  icon: LucideIcon;
  tone?: IconTone;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <IconTile icon={icon} tone={tone} />
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground">{title}</h1>
          <p className="text-sm text-muted-foreground">{description}</p>
        </div>
      </div>
      {action}
    </div>
  );
}

export function EmptyState({ icon, title, text, action }: { icon: LucideIcon; title: string; text: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-md border-2 border-dashed border-border bg-card px-6 py-12 text-center">
      <IconTile icon={icon} tone="primary" />
      <p className="mt-4 text-sm font-semibold text-foreground">{title}</p>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">{text}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export const pageClass = "mx-auto flex w-full max-w-5xl flex-col gap-6 p-4 sm:p-6";
export const cardClass = "rounded-md border border-border bg-card shadow-card";

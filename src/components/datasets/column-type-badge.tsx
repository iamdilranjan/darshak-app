import { CalendarIcon, HashIcon, ToggleLeftIcon, TypeIcon } from "lucide-react";

import type { ColumnType } from "@/lib/datasets/parse";
import { cn } from "@/lib/utils";

const styles: Record<ColumnType, { label: string; icon: typeof HashIcon; className: string }> = {
  integer: { label: "Integer", icon: HashIcon, className: "bg-[#EAF2FD] text-[#2F80ED]" },
  number: { label: "Number", icon: HashIcon, className: "bg-[#EAEDF7] text-[#3538CD]" },
  date: { label: "Date", icon: CalendarIcon, className: "bg-[#FFF6E6] text-[#A86A00]" },
  boolean: { label: "Yes/No", icon: ToggleLeftIcon, className: "bg-[#EBF2F1] text-[#0E9384]" },
  text: { label: "Text", icon: TypeIcon, className: "bg-muted text-muted-foreground" },
};

export function ColumnTypeBadge({ type, className }: { type: ColumnType; className?: string }) {
  const style = styles[type] ?? styles.text;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium",
        style.className,
        className,
      )}
    >
      <style.icon className="size-3" />
      {style.label}
    </span>
  );
}

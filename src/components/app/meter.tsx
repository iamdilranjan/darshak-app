import { cn } from "@/lib/utils";

// A usage bar: "Reports 3 / 5". Turns amber near the limit and red at it.
export function Meter({ label, used, limit, className }: { label: string; used: number; limit: number; className?: string }) {
  const share = limit > 0 ? Math.min(1, used / limit) : 0;
  const tone = share >= 1 ? "bg-[#E41F07]" : share >= 0.8 ? "bg-[#D98900]" : "bg-[#179F14]";
  return (
    <div className={cn("flex flex-col gap-1", className)}>
      <div className="flex items-baseline justify-between gap-2 text-xs">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-medium text-foreground tabular-nums">
          {used.toLocaleString("en-IN")} / {limit.toLocaleString("en-IN")}
        </span>
      </div>
      <div
        className="h-1.5 overflow-hidden rounded-full bg-muted"
        role="meter"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={limit}
        aria-valuenow={used}
      >
        <div className={cn("h-full rounded-full transition-[width]", tone)} style={{ width: `${Math.max(share * 100, used > 0 ? 3 : 0)}%` }} />
      </div>
    </div>
  );
}

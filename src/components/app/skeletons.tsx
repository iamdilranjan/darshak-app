import { cardClass } from "@/components/app/page-header";
import { cn } from "@/lib/utils";

// Loading placeholders shaped like the real pages, with a soft shimmer.

export function Bone({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return <div aria-hidden="true" style={style} className={cn("skeleton rounded-[4px]", className)} />;
}

// Announces loading once for screen readers; the bones themselves are hidden.
export function Loading({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div role="status" aria-live="polite" className={cn("contents", className)}>
      <span className="sr-only">Loading…</span>
      {children}
    </div>
  );
}

export function PageHeaderSkeleton({ action = true }: { action?: boolean }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <Bone className="size-10 rounded-md" />
        <div className="flex flex-col gap-2">
          <Bone className="h-5 w-40" />
          <Bone className="h-3.5 w-72 max-w-[60vw]" />
        </div>
      </div>
      {action && <Bone className="h-9 w-28 rounded-md" />}
    </div>
  );
}

export function StatTilesSkeleton({ count = 4, className }: { count?: number; className?: string }) {
  return (
    <div className={cn("grid grid-cols-2 gap-3 md:grid-cols-4", className)}>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className={cn(cardClass, "flex flex-col gap-3 p-3.5")}>
          <div className="flex items-center justify-between">
            <Bone className="h-3 w-20" />
            <Bone className="size-8 rounded-md" />
          </div>
          <Bone className="h-7 w-16" />
          <Bone className="h-3 w-24" />
        </div>
      ))}
    </div>
  );
}

export function CardGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className={cn(cardClass, "flex flex-col gap-4 p-4")}>
          <div className="flex items-center gap-3">
            <Bone className="size-10 rounded-md" />
            <div className="flex flex-1 flex-col gap-2">
              <Bone className="h-4 w-3/5" />
              <Bone className="h-3 w-2/5" />
            </div>
          </div>
          <Bone className="h-16 w-full" />
          <div className="flex gap-2">
            <Bone className="h-5 w-16" />
            <Bone className="h-5 w-20" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function ListSkeleton({ rows = 3, avatar = false }: { rows?: number; avatar?: boolean }) {
  return (
    <div className={cn(cardClass, "divide-y divide-border")}>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-3 p-4">
          <Bone className={avatar ? "size-8 rounded-full" : "size-9 rounded-md"} />
          <div className="flex flex-1 flex-col gap-2">
            <Bone className="h-4 w-48 max-w-[50%]" />
            <Bone className="h-3 w-72 max-w-[70%]" />
          </div>
          <Bone className="h-8 w-20 rounded-md" />
        </div>
      ))}
    </div>
  );
}

export function FormCardSkeleton({ fields = 2 }: { fields?: number }) {
  return (
    <div className={cn(cardClass, "grid gap-4 p-4 sm:p-5 md:grid-cols-[240px_minmax(0,720px)] md:gap-x-10")}>
      <div className="flex flex-col gap-2">
        <Bone className="h-4 w-28" />
        <Bone className="h-3 w-44" />
      </div>
      <div className="flex flex-col gap-4">
        {Array.from({ length: fields }, (_, i) => (
          <div key={i} className="flex flex-col gap-2">
            <Bone className="h-3 w-24" />
            <Bone className="h-9 w-full rounded-md" />
          </div>
        ))}
        <Bone className="h-9 w-24 rounded-md" />
      </div>
    </div>
  );
}

export function ChartCardSkeleton({ className }: { className?: string }) {
  const bars = [40, 65, 50, 80, 55, 90, 70, 60];
  return (
    <div className={cn(cardClass, "flex flex-col gap-4 p-4", className)}>
      <div className="flex items-center justify-between">
        <Bone className="h-4 w-36" />
        <Bone className="h-3 w-16" />
      </div>
      <div className="flex h-40 items-end gap-3 border-b border-border pb-px">
        {bars.map((h, i) => (
          <Bone key={i} className="flex-1 rounded-b-none" style={{ height: `${h}%` }} />
        ))}
      </div>
    </div>
  );
}

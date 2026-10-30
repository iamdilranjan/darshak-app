"use client";

import { BlocksIcon, CheckCircle2Icon, CheckIcon, ChevronLeftIcon, DatabaseIcon, Loader2Icon, MergeIcon, SheetIcon, UploadCloudIcon } from "lucide-react";

import { IconTile, type IconTone } from "@/components/icon-tile";
import { DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

// One layout for every "Add data" source, so File, Google Sheets and Database
// look and behave the same: same header, 3-step progress, body, and footer.

export type SourceKind = "file" | "sheet" | "database" | "app" | "join";

export const SOURCE_META: Record<SourceKind, { icon: typeof UploadCloudIcon; tone: IconTone; title: string; steps: [string, string, string] }> = {
  file: { icon: UploadCloudIcon, tone: "neutral", title: "Upload a file", steps: ["Choose file", "Check columns", "Create report"] },
  sheet: { icon: SheetIcon, tone: "neutral", title: "Google Sheets", steps: ["Paste link", "Pick tabs", "Create report"] },
  database: { icon: DatabaseIcon, tone: "neutral", title: "Database", steps: ["Connect", "Write query", "Create report"] },
  app: { icon: BlocksIcon, tone: "neutral", title: "Business apps", steps: ["Pick app", "Connect", "Create report"] },
  join: { icon: MergeIcon, tone: "neutral", title: "Join two reports", steps: ["Pick reports", "Match columns", "Create report"] },
};

// Same width for every source dialog.
export const SOURCE_DIALOG_CLASS = "max-h-[92svh] overflow-y-auto sm:max-w-2xl";

export function SourceHeader({
  source,
  step,
  description,
  onBack,
  busy,
  logo,
  title,
}: {
  source: SourceKind;
  // A specific app's logo and name instead of the source's generic ones.
  logo?: React.ReactNode;
  title?: string;
  step: 0 | 1 | 2;
  description: React.ReactNode;
  onBack?: () => void;
  busy?: boolean;
}) {
  const meta = SOURCE_META[source];
  return (
    <DialogHeader className="gap-3">
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          disabled={busy}
          className="flex w-fit items-center gap-1 text-xs font-medium text-muted-foreground hover:text-primary disabled:opacity-50"
        >
          <ChevronLeftIcon className="size-3.5" />
          All sources
        </button>
      )}
      <div className="flex items-start gap-3">
        {logo ?? <IconTile icon={meta.icon} tone={meta.tone} />}
        <div className="min-w-0">
          <DialogTitle>{title ?? meta.title}</DialogTitle>
          <DialogDescription className="mt-0.5">{description}</DialogDescription>
        </div>
      </div>
      <Stepper steps={meta.steps} current={step} />
    </DialogHeader>
  );
}

function Stepper({ steps, current }: { steps: readonly string[]; current: number }) {
  return (
    <ol className="flex items-center gap-2 text-xs" aria-label="Steps">
      {steps.map((label, i) => {
        const state = i < current ? "done" : i === current ? "active" : "todo";
        return (
          <li key={label} className="flex min-w-0 flex-1 items-center gap-2" aria-current={state === "active" ? "step" : undefined}>
            <span
              className={cn(
                "flex size-5 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold",
                state === "done" && "bg-primary text-primary-foreground",
                state === "active" && "border-2 border-primary text-primary",
                state === "todo" && "border border-border text-muted-foreground",
              )}
            >
              {state === "done" ? <CheckIcon className="size-3" /> : i + 1}
            </span>
            <span className={cn("truncate", state === "todo" ? "text-muted-foreground" : "font-medium text-foreground")}>{label}</span>
            {i < steps.length - 1 && <span className={cn("h-px flex-1", i < current ? "bg-primary" : "bg-border")} />}
          </li>
        );
      })}
    </ol>
  );
}

// Footer: secondary action on the left, the one primary action on the right.
export function SourceFooter({ secondary, primary }: { secondary?: React.ReactNode; primary: React.ReactNode }) {
  return (
    <div className="-mx-4 -mb-4 flex items-center justify-between gap-2 rounded-b-xl border-t border-border bg-muted/50 p-4">
      <div>{secondary}</div>
      <div className="flex items-center gap-2">{primary}</div>
    </div>
  );
}

export function SourceError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
      {message}
    </p>
  );
}

export function SourceSuccess({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p className="flex items-center gap-2 rounded-md bg-[#E8F9E8] px-3 py-2 text-sm text-[#146E12]">
      <CheckCircle2Icon className="size-4 shrink-0" />
      {message}
    </p>
  );
}

// The same "building your report" progress for every source.
export function CreatingReport({ stage }: { stage: 0 | 1 | 2 }) {
  const stages = ["Getting your data", "Finding insights", "Building your report"];
  return (
    <ol className="flex flex-col gap-3 rounded-md border border-border bg-muted/40 p-4">
      {stages.map((label, i) => (
        <li key={label} className="flex items-center gap-3 text-sm">
          {i < stage ? (
            <CheckCircle2Icon className="size-4 text-[#157F12]" />
          ) : i === stage ? (
            <Loader2Icon className="size-4 animate-spin text-primary" />
          ) : (
            <span className="size-4 rounded-full border border-border" />
          )}
          <span className={cn(i > stage && "text-muted-foreground")}>{label}</span>
        </li>
      ))}
    </ol>
  );
}

export function FieldBlock({ label, hint, children, className }: { label: string; hint?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      {children}
      {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
    </div>
  );
}

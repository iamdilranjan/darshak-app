"use client";

import {
  AlertTriangleIcon,
  CheckCircle2Icon,
  ChevronLeftIcon,
  FileSpreadsheetIcon,
  Loader2Icon,
  UploadCloudIcon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

import { BackToSources, useDialogOpen, type SourceDialogProps } from "@/components/connectors/source-dialog-state";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { NativeSelect } from "@/components/ui/native-select";
import { analyzeDataset } from "@/lib/datasets/analyze";
import { suggestTypes, TYPE_LABELS, type TypeHint } from "@/lib/datasets/data-check";
import {
  applyColumnTypes,
  fileTypeOf,
  formatBytes,
  MAX_FILE_SIZE,
  parseFile,
  type ColumnType,
  type ParsedDataset,
} from "@/lib/datasets/parse";
import { primeTable } from "@/lib/datasets/use-table";
import { createClient } from "@/lib/supabase/client";
import type { Json } from "@/lib/supabase/database.types";
import { cn } from "@/lib/utils";

type Step = "analyzing" | "uploading" | "saving";
type State =
  | { kind: "pick" }
  | { kind: "reading" }
  | { kind: "check"; parsed: ParsedDataset; types: Record<string, ColumnType>; hints: Record<string, TypeHint> }
  | { kind: "working"; step: Step }
  | { kind: "error"; message: string };

const steps: { id: Step; label: string }[] = [
  { id: "analyzing", label: "Finding insights" },
  { id: "uploading", label: "Uploading securely" },
  { id: "saving", label: "Building your report" },
];

// Upload → Data check (confirm column types) → report.
export function UploadDialog({ orgId, trigger, ...control }: { orgId: string } & SourceDialogProps) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useDialogOpen(control);
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [state, setState] = useState<State>({ kind: "pick" });
  const busy = state.kind === "working" || state.kind === "reading";

  async function pick(next: File | undefined) {
    if (!next) return;
    if (!fileTypeOf(next.name)) return setState({ kind: "error", message: "Please choose a CSV, Excel (.xlsx, .xls) or JSON file." });
    if (next.size > MAX_FILE_SIZE) return setState({ kind: "error", message: `That file is ${formatBytes(next.size)}. The limit is 25 MB.` });
    setFile(next);
    setState({ kind: "reading" });
    try {
      const parsed = await parseFile(next);
      setState({
        kind: "check",
        parsed,
        types: Object.fromEntries(parsed.columns.map((c) => [c.name, c.type])),
        hints: suggestTypes(parsed.columns, parsed.rows),
      });
    } catch (e) {
      setState({ kind: "error", message: e instanceof Error ? e.message : "Couldn't read that file." });
    }
  }

  function reset() {
    setFile(null);
    setState({ kind: "pick" });
  }

  async function upload() {
    if (!file || state.kind !== "check") return;
    const fileType = fileTypeOf(file.name)!;
    const parsed = applyColumnTypes(
      state.parsed,
      Object.entries(state.types).map(([name, type]) => ({ name, type })),
    );
    const supabase = createClient();

    try {
      setState({ kind: "working", step: "analyzing" });
      const analysis = analyzeDataset(parsed);

      setState({ kind: "working", step: "uploading" });
      const id = crypto.randomUUID();
      const path = `${orgId}/${id}/${file.name.replace(/[^\w.-]+/g, "_")}`;
      const { error: uploadError } = await supabase.storage
        .from("datasets")
        .upload(path, file, { contentType: file.type || undefined, upsert: false });
      if (uploadError) throw new Error(uploadError.message);

      setState({ kind: "working", step: "saving" });
      const { error: insertError } = await supabase.from("datasets").insert({
        id,
        org_id: orgId,
        name: file.name.replace(/\.[^.]+$/, ""),
        file_name: file.name,
        file_path: path,
        file_type: fileType,
        file_size: file.size,
        row_count: parsed.rowCount,
        column_count: parsed.columns.length,
        columns: parsed.columns as unknown as NonNullable<Json>,
        preview: parsed.preview as unknown as NonNullable<Json>,
        analysis: analysis as unknown as NonNullable<Json>,
        analyzed_at: new Date().toISOString(),
      });
      if (insertError) {
        await supabase.storage.from("datasets").remove([path]);
        throw new Error(insertError.message);
      }

      primeTable({ id, filePath: path }, { columns: parsed.columns, rows: parsed.rows });
      setOpen(false);
      reset();
      router.push(`/app/reports/${id}`);
      router.refresh();
    } catch (error) {
      setState({ kind: "error", message: error instanceof Error ? error.message : "Upload failed. Please try again." });
    }
  }

  const hintCount = state.kind === "check" ? Object.keys(state.hints).filter((n) => state.types[n] === "text").length : 0;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (busy) return;
        setOpen(next);
        if (!next) reset();
      }}
    >
      {trigger !== null && (
        <DialogTrigger
          render={
            trigger ?? (
              <Button>
                <UploadCloudIcon />
                Upload file
              </Button>
            )
          }
        />
      )}
      <DialogContent className={cn(state.kind === "check" ? "sm:max-w-2xl" : "sm:max-w-lg")}>
        {state.kind === "check" ? (
          <>
            <DialogHeader>
              <DialogTitle>Check your columns</DialogTitle>
              <DialogDescription>
                Darshak detected these types. Fix anything that looks off — correct types mean correct KPIs, charts and AI answers.
              </DialogDescription>
            </DialogHeader>

            {hintCount > 0 && (
              <p className="flex items-center gap-2 rounded-md bg-[#FFF6E6] px-3 py-2 text-sm text-[#8A5700]">
                <AlertTriangleIcon className="size-4 shrink-0" />
                {hintCount} column{hintCount > 1 ? "s" : ""} might be the wrong type. Suggestions are marked below.
              </p>
            )}

            <div className="max-h-[50svh] overflow-y-auto rounded-md border border-border">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-muted text-left text-xs text-muted-foreground">
                  <tr>
                    <th className="px-3 py-2 font-medium">Column</th>
                    <th className="hidden px-3 py-2 font-medium sm:table-cell">Example values</th>
                    <th className="px-3 py-2 font-medium">Type</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {state.parsed.columns.map((col) => {
                    const hint = state.hints[col.name];
                    const showHint = hint && state.types[col.name] === "text";
                    return (
                      <tr key={col.name} className={showHint ? "bg-[#FFF6E6]/50" : undefined}>
                        <td className="px-3 py-2">
                          <p className="font-medium text-foreground">{col.name}</p>
                          {showHint && (
                            <button
                              type="button"
                              onClick={() => setState({ ...state, types: { ...state.types, [col.name]: hint.suggested } })}
                              className="mt-0.5 text-left text-xs text-[#8A5700] underline-offset-2 hover:underline"
                            >
                              ⚠ {hint.reason} — use {TYPE_LABELS[hint.suggested]}?
                            </button>
                          )}
                        </td>
                        <td className="hidden max-w-56 truncate px-3 py-2 text-xs text-muted-foreground sm:table-cell">
                          {col.sample.slice(0, 3).join(", ") || "—"}
                        </td>
                        <td className="w-40 px-3 py-2">
                          <NativeSelect
                            aria-label={`Type of ${col.name}`}
                            value={state.types[col.name]}
                            onChange={(e) =>
                              setState({ ...state, types: { ...state.types, [col.name]: e.target.value as ColumnType } })
                            }
                          >
                            {(Object.keys(TYPE_LABELS) as ColumnType[]).map((t) => (
                              <option key={t} value={t}>
                                {TYPE_LABELS[t]}
                              </option>
                            ))}
                          </NativeSelect>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <p className="text-xs text-muted-foreground">
              {state.parsed.rowCount.toLocaleString("en-IN")} rows · {state.parsed.columns.length} columns from {file?.name}
            </p>

            <DialogFooter>
              <Button variant="ghost" onClick={reset}>
                <ChevronLeftIcon />
                Choose another file
              </Button>
              <Button onClick={upload}>
                <CheckCircle2Icon />
                Looks good — create report
              </Button>
            </DialogFooter>
          </>
        ) : (
          <>
            <DialogHeader>
              <BackToSources onBack={control.onBack} disabled={busy} />
              <DialogTitle>Upload a file</DialogTitle>
              <DialogDescription>CSV, Excel (.xlsx, .xls) or JSON, up to 25 MB. The first row should be column names.</DialogDescription>
            </DialogHeader>

            {state.kind === "working" ? (
              <ol className="flex flex-col gap-3 rounded-md border border-border bg-muted/50 p-4">
                {steps.map((s, i) => {
                  const current = steps.findIndex((x) => x.id === state.step);
                  const status = i < current ? "done" : i === current ? "active" : "pending";
                  return (
                    <li key={s.id} className="flex items-center gap-3 text-sm">
                      {status === "done" ? (
                        <CheckCircle2Icon className="size-4 text-[#179F14]" />
                      ) : status === "active" ? (
                        <Loader2Icon className="size-4 animate-spin text-primary" />
                      ) : (
                        <span className="size-4 rounded-full border border-border" />
                      )}
                      <span className={cn(status === "pending" && "text-muted-foreground")}>{s.label}</span>
                    </li>
                  );
                })}
              </ol>
            ) : state.kind === "reading" ? (
              <div className="flex items-center gap-3 rounded-md border border-border p-4 text-sm">
                <FileSpreadsheetIcon className="size-5 text-[#0E9384]" />
                <span className="min-w-0 flex-1 truncate">{file?.name}</span>
                <Loader2Icon className="size-4 animate-spin text-primary" />
                <span className="text-muted-foreground">Reading…</span>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragging(false);
                  pick(e.dataTransfer.files[0]);
                }}
                className={cn(
                  "flex flex-col items-center gap-3 rounded-md border-2 border-dashed px-6 py-10 text-center transition-colors",
                  dragging ? "border-primary bg-accent" : "border-border hover:border-primary/50 hover:bg-muted/50",
                )}
              >
                <span className="flex size-12 items-center justify-center rounded-md bg-accent text-primary">
                  <UploadCloudIcon className="size-6" />
                </span>
                <span className="text-sm">
                  <span className="font-medium text-primary">Click to choose a file</span> or drag and drop it here
                </span>
                <span className="text-xs text-muted-foreground">CSV, XLSX, XLS or JSON · max 25 MB</span>
              </button>
            )}

            {state.kind === "error" && (
              <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {state.message}
              </p>
            )}
          </>
        )}

        <input
          ref={inputRef}
          type="file"
          accept=".csv,.xlsx,.xls,.json"
          className="hidden"
          onChange={(e) => {
            pick(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </DialogContent>
    </Dialog>
  );
}

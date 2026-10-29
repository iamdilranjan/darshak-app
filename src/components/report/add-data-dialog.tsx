"use client";

import { CheckCircle2Icon, FilePlus2Icon, Loader2Icon, UploadCloudIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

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
import { analyzeDataset } from "@/lib/datasets/analyze";
import { applyColumnTypes, fileTypeOf, formatBytes, MAX_FILE_SIZE, parseFile, type ParsedDataset } from "@/lib/datasets/parse";
import { loadTable, primeTable, type DatasetRef } from "@/lib/datasets/use-table";
import { checkColumns, mergeRows } from "@/lib/reports/merge";
import { createClient } from "@/lib/supabase/client";
import type { Json } from "@/lib/supabase/database.types";
import { cn } from "@/lib/utils";

type State =
  | { kind: "idle" }
  | { kind: "checking" }
  | { kind: "mismatch"; missing: string[]; extra: string[] }
  | { kind: "ready"; parsed: ParsedDataset; order: number[] }
  | { kind: "saving"; step: string }
  | { kind: "error"; message: string };

// Adds rows from another file with the same columns (e.g. next month's export).
export function AddDataDialog({
  dataset,
  orgId,
  rowCount,
}: {
  dataset: DatasetRef & { columns: NonNullable<DatasetRef["columns"]> };
  orgId: string;
  rowCount: number;
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [state, setState] = useState<State>({ kind: "idle" });
  const busy = state.kind === "checking" || state.kind === "saving";

  async function pick(next: File | undefined) {
    if (!next) return;
    if (!fileTypeOf(next.name)) return setState({ kind: "error", message: "Please choose a CSV, Excel or JSON file." });
    if (next.size > MAX_FILE_SIZE) return setState({ kind: "error", message: `That file is ${formatBytes(next.size)}. The limit is 25 MB.` });
    setFile(next);
    setState({ kind: "checking" });
    try {
      const parsed = await parseFile(next);
      const check = checkColumns(
        dataset.columns.map((c) => c.name),
        parsed.columns.map((c) => c.name),
      );
      setState(check.ok ? { kind: "ready", parsed, order: check.order } : { kind: "mismatch", missing: check.missing, extra: check.extra });
    } catch (e) {
      setState({ kind: "error", message: e instanceof Error ? e.message : "Couldn't read that file." });
    }
  }

  async function merge() {
    if (state.kind !== "ready") return;
    const supabase = createClient();
    try {
      setState({ kind: "saving", step: "Combining data…" });
      const current = await loadTable(dataset);
      const rows = mergeRows(current.rows, state.parsed.rows, state.order);

      // Store the combined data as one CSV, then re-read it so types and stats are fresh.
      const Papa = (await import("papaparse")).default;
      const csv = Papa.unparse({ fields: current.columns.map((c) => c.name), data: rows.map((r) => r.map((v) => v ?? "")) });
      const mergedFile = new File([csv], `${dataset.name}.csv`, { type: "text/csv" });
      if (mergedFile.size > MAX_FILE_SIZE) throw new Error("The combined data would be larger than 25 MB.");
      // Keep the report's confirmed column types for the combined data.
      const parsed = applyColumnTypes(await parseFile(mergedFile), current.columns);

      setState({ kind: "saving", step: "Updating insights…" });
      const analysis = analyzeDataset(parsed);

      setState({ kind: "saving", step: "Saving…" });
      const path = `${orgId}/${dataset.id}/combined-${Date.now()}.csv`;
      const { error: uploadError } = await supabase.storage.from("datasets").upload(path, mergedFile, { contentType: "text/csv" });
      if (uploadError) throw new Error(uploadError.message);

      const { error: updateError } = await supabase
        .from("datasets")
        .update({
          file_path: path,
          file_name: mergedFile.name,
          file_type: "csv",
          file_size: mergedFile.size,
          row_count: parsed.rowCount,
          column_count: parsed.columns.length,
          columns: parsed.columns as unknown as NonNullable<Json>,
          preview: parsed.preview as unknown as NonNullable<Json>,
          analysis: analysis as unknown as NonNullable<Json>,
          analyzed_at: new Date().toISOString(),
        })
        .eq("id", dataset.id);
      if (updateError) {
        await supabase.storage.from("datasets").remove([path]);
        throw new Error(updateError.message);
      }
      await supabase.storage.from("datasets").remove([dataset.filePath]);

      primeTable({ id: dataset.id, filePath: path }, { columns: parsed.columns, rows: parsed.rows });
      setOpen(false);
      setFile(null);
      setState({ kind: "idle" });
      router.refresh();
    } catch (e) {
      setState({ kind: "error", message: e instanceof Error ? e.message : "Couldn't add the data." });
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (busy) return;
        setOpen(next);
        if (!next) {
          setFile(null);
          setState({ kind: "idle" });
        }
      }}
    >
      <DialogTrigger render={<Button variant="outline" />}>
        <FilePlus2Icon />
        Append rows
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Append rows to this report</DialogTitle>
          <DialogDescription>
            Upload another file with the same columns — like next month&apos;s export. Rows are added and every KPI, chart and
            insight updates.
          </DialogDescription>
        </DialogHeader>

        <button
          type="button"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
          className={cn(
            "flex flex-col items-center gap-2 rounded-md border-2 border-dashed border-border px-6 py-8 text-center transition-colors hover:border-primary/50 hover:bg-muted/50",
            busy && "pointer-events-none opacity-60",
          )}
        >
          <UploadCloudIcon className="size-6 text-primary" />
          <span className="text-sm">
            {file ? (
              <span className="font-medium">{file.name}</span>
            ) : (
              <>
                <span className="font-medium text-primary">Choose a file</span> (CSV, Excel or JSON)
              </>
            )}
          </span>
        </button>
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

        {state.kind === "checking" && (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2Icon className="size-4 animate-spin" /> Checking columns…
          </p>
        )}
        {state.kind === "ready" && (
          <p className="flex items-center gap-2 rounded-md bg-[#E8F9E8] px-3 py-2 text-sm text-[#146E12]">
            <CheckCircle2Icon className="size-4 shrink-0" />
            Columns match. {state.parsed.rowCount.toLocaleString("en-IN")} rows will be added to the{" "}
            {rowCount.toLocaleString("en-IN")} already here.
          </p>
        )}
        {state.kind === "mismatch" && (
          <div className="rounded-md bg-[#FFF6E6] px-3 py-2 text-sm text-[#8A5700]">
            <p className="font-medium">This file has different columns, so it can&apos;t be added here.</p>
            {state.missing.length > 0 && <p className="mt-1">Missing: {state.missing.join(", ")}</p>}
            {state.extra.length > 0 && <p className="mt-1">Not in this report: {state.extra.join(", ")}</p>}
            <p className="mt-1">Upload it from Home as a new report instead.</p>
          </div>
        )}
        {state.kind === "saving" && (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2Icon className="size-4 animate-spin text-primary" /> {state.step}
          </p>
        )}
        {state.kind === "error" && <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{state.message}</p>}

        <DialogFooter>
          <Button onClick={merge} disabled={state.kind !== "ready"}>
            Add rows
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

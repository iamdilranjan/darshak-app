"use client";

import { AlertTriangleIcon, ChevronLeftIcon, FileSpreadsheetIcon, Loader2Icon, UploadCloudIcon, XIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

import { useDialogOpen, type SourceDialogProps } from "@/components/connectors/source-dialog-state";
import {
  CreatingReport,
  FieldBlock,
  SOURCE_DIALOG_CLASS,
  SourceError,
  SourceFooter,
  SourceHeader,
} from "@/components/connectors/source-shell";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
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

type Checked = { file: File; parsed: ParsedDataset; types: Record<string, ColumnType>; hints: Record<string, TypeHint> };

// Choose file → Check columns (confirm types) → Create report.
export function UploadDialog({ orgId, trigger, ...control }: { orgId: string } & SourceDialogProps) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useDialogOpen(control);
  const [dragging, setDragging] = useState(false);
  const [reading, setReading] = useState<string | null>(null);
  const [checked, setChecked] = useState<Checked | null>(null);
  const [name, setName] = useState("");
  const [stage, setStage] = useState<0 | 1 | 2 | null>(null);
  const [error, setError] = useState<string | null>(null);
  const busy = reading !== null || stage !== null;
  const step = stage !== null ? 2 : checked ? 1 : 0;

  function reset() {
    setChecked(null);
    setReading(null);
    setStage(null);
    setError(null);
    setName("");
  }

  async function pick(file: File | undefined) {
    if (!file) return;
    setError(null);
    if (!fileTypeOf(file.name)) return setError("Please choose a CSV, Excel (.xlsx, .xls) or JSON file.");
    if (file.size > MAX_FILE_SIZE) return setError(`That file is ${formatBytes(file.size)}. The limit is 25 MB.`);
    setReading(file.name);
    try {
      const parsed = await parseFile(file);
      setChecked({
        file,
        parsed,
        types: Object.fromEntries(parsed.columns.map((c) => [c.name, c.type])),
        hints: suggestTypes(parsed.columns, parsed.rows),
      });
      setName(file.name.replace(/\.[^.]+$/, ""));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't read that file.");
    } finally {
      setReading(null);
    }
  }

  async function create() {
    if (!checked) return;
    const { file } = checked;
    const parsed = applyColumnTypes(
      checked.parsed,
      Object.entries(checked.types).map(([n, type]) => ({ name: n, type })),
    );
    const supabase = createClient();
    setError(null);
    try {
      setStage(0);
      const id = crypto.randomUUID();
      const path = `${orgId}/${id}/${file.name.replace(/[^\w.-]+/g, "_")}`;
      const { error: uploadError } = await supabase.storage
        .from("datasets")
        .upload(path, file, { contentType: file.type || undefined, upsert: false });
      if (uploadError) throw new Error(uploadError.message);

      setStage(1);
      const analysis = analyzeDataset(parsed);

      setStage(2);
      const { error: insertError } = await supabase.from("datasets").insert({
        id,
        org_id: orgId,
        name: (name.trim() || file.name.replace(/\.[^.]+$/, "")).slice(0, 200),
        file_name: file.name,
        file_path: path,
        file_type: fileTypeOf(file.name)!,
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
      router.push(`/app/reports/${id}`);
      router.refresh();
      setOpen(false);
      reset();
    } catch (e) {
      // Stay on the check step with everything kept, so trying again is one click.
      setStage(null);
      setError(e instanceof Error ? e.message : "Upload failed. Please try again.");
    }
  }

  const hintCount = checked ? Object.keys(checked.hints).filter((n) => checked.types[n] === "text").length : 0;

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
      <DialogContent className={SOURCE_DIALOG_CLASS}>
        <SourceHeader
          source="file"
          step={step}
          onBack={control.onBack}
          busy={busy}
          description={
            step === 0
              ? "CSV, Excel (.xlsx, .xls) or JSON, up to 25 MB. The first row should be column names."
              : "Darshak detected these column types. Fix anything that looks off — correct types mean correct KPIs, charts and AI answers."
          }
        />

        {stage !== null ? (
          <CreatingReport stage={stage} />
        ) : !checked ? (
          <button
            type="button"
            disabled={busy}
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
            {reading ? (
              <>
                <Loader2Icon className="size-8 animate-spin text-primary" />
                <span className="text-sm">
                  Reading <span className="font-medium">{reading}</span>…
                </span>
              </>
            ) : (
              <>
                <span className="flex size-12 items-center justify-center rounded-md bg-accent text-primary">
                  <UploadCloudIcon className="size-6" />
                </span>
                <span className="text-sm">
                  <span className="font-medium text-primary">Click to choose a file</span> or drag and drop it here
                </span>
                <span className="text-xs text-muted-foreground">CSV, XLSX, XLS or JSON · max 25 MB</span>
              </>
            )}
          </button>
        ) : (
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-3 rounded-md border border-border p-3">
              <span className="flex size-9 items-center justify-center rounded-md bg-[#EBF2F1] text-[#0E9384]">
                <FileSpreadsheetIcon className="size-5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{checked.file.name}</p>
                <p className="text-xs text-muted-foreground">
                  {checked.parsed.rowCount.toLocaleString("en-IN")} rows · {checked.parsed.columns.length} columns ·{" "}
                  {formatBytes(checked.file.size)}
                </p>
              </div>
              <Button variant="ghost" size="icon" aria-label="Choose a different file" onClick={reset}>
                <XIcon />
              </Button>
            </div>

            {hintCount > 0 && (
              <p className="flex items-center gap-2 rounded-md bg-[#FFF6E6] px-3 py-2 text-sm text-[#8A5700]">
                <AlertTriangleIcon className="size-4 shrink-0" />
                {hintCount} column{hintCount > 1 ? "s" : ""} might be the wrong type. Suggestions are marked below.
              </p>
            )}

            <div className="max-h-[40svh] overflow-y-auto rounded-md border border-border">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-muted text-left text-xs text-muted-foreground">
                  <tr>
                    <th className="px-3 py-2 font-medium">Column</th>
                    <th className="hidden px-3 py-2 font-medium sm:table-cell">Example values</th>
                    <th className="px-3 py-2 font-medium">Type</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {checked.parsed.columns.map((col) => {
                    const hint = checked.hints[col.name];
                    const showHint = hint && checked.types[col.name] === "text";
                    return (
                      <tr key={col.name} className={showHint ? "bg-[#FFF6E6]/50" : undefined}>
                        <td className="px-3 py-2">
                          <p className="font-medium text-foreground">{col.name}</p>
                          {showHint && (
                            <button
                              type="button"
                              onClick={() => setChecked({ ...checked, types: { ...checked.types, [col.name]: hint.suggested } })}
                              className="mt-0.5 text-left text-xs text-[#8A5700] underline-offset-2 hover:underline"
                            >
                              ⚠ {hint.reason} — use {TYPE_LABELS[hint.suggested]}?
                            </button>
                          )}
                        </td>
                        <td className="hidden max-w-56 truncate px-3 py-2 text-xs text-muted-foreground sm:table-cell">
                          {col.sample.slice(0, 3).join(", ") || "—"}
                        </td>
                        <td className="w-44 min-w-44 px-3 py-2">
                          <NativeSelect
                            aria-label={`Type of ${col.name}`}
                            value={checked.types[col.name]}
                            onChange={(e) =>
                              setChecked({ ...checked, types: { ...checked.types, [col.name]: e.target.value as ColumnType } })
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

            <FieldBlock label="Report name">
              <Input value={name} maxLength={200} onChange={(e) => setName(e.target.value)} />
            </FieldBlock>
          </div>
        )}

        <SourceError message={error} />

        {stage === null && (
          <SourceFooter
            secondary={
              checked && (
                <Button variant="ghost" onClick={reset}>
                  <ChevronLeftIcon />
                  Back
                </Button>
              )
            }
            primary={
              checked ? (
                <Button onClick={create}>Create report</Button>
              ) : (
                <Button onClick={() => inputRef.current?.click()} disabled={busy}>
                  Choose file
                </Button>
              )
            }
          />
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

"use client";

import { CheckCircle2Icon, FileSpreadsheetIcon, Loader2Icon, UploadCloudIcon, XIcon } from "lucide-react";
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
import { fileTypeOf, formatBytes, MAX_FILE_SIZE, parseFile } from "@/lib/datasets/parse";
import { primeTable } from "@/lib/datasets/use-table";
import { createClient } from "@/lib/supabase/client";
import type { Json } from "@/lib/supabase/database.types";
import { cn } from "@/lib/utils";

type Step = "reading" | "analyzing" | "uploading" | "saving";
type State =
  | { kind: "idle" }
  | { kind: "working"; step: Step }
  | { kind: "error"; message: string };

const steps: { id: Step; label: string }[] = [
  { id: "reading", label: "Reading and checking your file" },
  { id: "analyzing", label: "Finding insights" },
  { id: "uploading", label: "Uploading securely" },
  { id: "saving", label: "Saving dataset" },
];

export function UploadDialog({
  orgId,
  trigger,
}: {
  orgId: string;
  trigger?: React.ReactElement;
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [state, setState] = useState<State>({ kind: "idle" });
  const busy = state.kind === "working";

  function pick(next: File | undefined) {
    if (!next) return;
    if (!fileTypeOf(next.name)) {
      setState({ kind: "error", message: "Please choose a CSV, Excel (.xlsx, .xls) or JSON file." });
      return;
    }
    if (next.size > MAX_FILE_SIZE) {
      setState({ kind: "error", message: `That file is ${formatBytes(next.size)}. The limit is 25 MB.` });
      return;
    }
    setFile(next);
    setState({ kind: "idle" });
  }

  function reset() {
    setFile(null);
    setState({ kind: "idle" });
  }

  async function upload() {
    if (!file) return;
    const fileType = fileTypeOf(file.name)!;
    const supabase = createClient();

    try {
      setState({ kind: "working", step: "reading" });
      const parsed = await parseFile(file);

      setState({ kind: "working", step: "analyzing" });
      const analysis = analyzeDataset(parsed);

      setState({ kind: "working", step: "uploading" });
      const id = crypto.randomUUID();
      const safeName = file.name.replace(/[^\w.-]+/g, "_");
      const path = `${orgId}/${id}/${safeName}`;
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

      primeTable(id, { columns: parsed.columns, rows: parsed.rows });
      setOpen(false);
      reset();
      router.push(`/app/datasets/${id}`);
      router.refresh();
    } catch (error) {
      setState({ kind: "error", message: error instanceof Error ? error.message : "Upload failed. Please try again." });
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (busy) return;
        setOpen(next);
        if (!next) reset();
      }}
    >
      <DialogTrigger
        render={
          trigger ?? (
            <Button>
              <UploadCloudIcon />
              Upload dataset
            </Button>
          )
        }
      />
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Upload a dataset</DialogTitle>
          <DialogDescription>CSV, Excel (.xlsx, .xls) or JSON, up to 25 MB. The first row should be column names.</DialogDescription>
        </DialogHeader>

        {busy ? (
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
        ) : file ? (
          <div className="flex items-center gap-3 rounded-md border border-border p-3">
            <span className="flex size-10 items-center justify-center rounded-md bg-[#EBF2F1] text-[#0E9384]">
              <FileSpreadsheetIcon className="size-5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{file.name}</p>
              <p className="text-xs text-muted-foreground">{formatBytes(file.size)}</p>
            </div>
            <Button variant="ghost" size="icon" onClick={reset} aria-label="Remove file">
              <XIcon />
            </Button>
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

        {state.kind === "error" && (
          <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {state.message}
          </p>
        )}

        <DialogFooter>
          <Button onClick={upload} disabled={!file || busy}>
            {busy && <Loader2Icon className="animate-spin" />}
            Upload
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

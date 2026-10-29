"use client";

import { Loader2Icon, WandSparklesIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { analyzeDataset } from "@/lib/datasets/analyze";
import { applyColumnTypes, parseFile, type ColumnInfo } from "@/lib/datasets/parse";
import { createClient } from "@/lib/supabase/client";
import type { Json } from "@/lib/supabase/database.types";

// (Re)runs analysis by downloading the stored file and parsing it in the browser.
export function AnalyzeButton({
  id,
  filePath,
  fileName,
  columns,
  label = "Analyze dataset",
  variant = "default",
}: {
  id: string;
  filePath: string;
  fileName: string;
  columns?: Pick<ColumnInfo, "name" | "type">[];
  label?: string;
  variant?: "default" | "outline";
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run() {
    setBusy(true);
    setError(null);
    try {
      const supabase = createClient();
      const { data: blob, error: downloadError } = await supabase.storage.from("datasets").download(filePath);
      if (downloadError || !blob) throw new Error(downloadError?.message ?? "Couldn't download the file.");

      const analysis = analyzeDataset(applyColumnTypes(await parseFile(new File([blob], fileName)), columns));
      const { error: updateError } = await supabase
        .from("datasets")
        .update({ analysis: analysis as unknown as NonNullable<Json>, analyzed_at: new Date().toISOString() })
        .eq("id", id);
      if (updateError) throw new Error(updateError.message);

      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Analysis failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col items-center gap-2">
      <Button onClick={run} disabled={busy} variant={variant}>
        {busy ? <Loader2Icon className="animate-spin" /> : <WandSparklesIcon />}
        {busy ? "Analyzing…" : label}
      </Button>
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}

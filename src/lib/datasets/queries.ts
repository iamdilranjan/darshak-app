import "server-only";

import { cache } from "react";

import { ANALYSIS_VERSION, type Analysis } from "@/lib/datasets/analyze";
import type { Cell, ColumnInfo } from "@/lib/datasets/parse";
import type { Metric } from "@/lib/query/engine";
import type { Json } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";

function isCurrentAnalysis(value: Json | null): value is Json & Analysis {
  return typeof value === "object" && value !== null && !Array.isArray(value) && value.version === ANALYSIS_VERSION;
}

export type DatasetSummary = {
  id: string;
  name: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  rowCount: number;
  columnCount: number;
  createdAt: string;
};

export type Dataset = DatasetSummary & {
  filePath: string;
  columns: ColumnInfo[];
  preview: Cell[][];
  createdBy: string | null;
  orgId: string;
  metrics: (Metric & { id: string })[];
  // Null when not analyzed yet, or analyzed by an older engine version.
  analysis: Analysis | null;
};

export async function listDatasets(orgId: string): Promise<DatasetSummary[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("datasets")
    .select("id, name, file_name, file_type, file_size, row_count, column_count, created_at")
    .eq("org_id", orgId)
    .order("created_at", { ascending: false });
  if (error) throw error;

  return data.map((d) => ({
    id: d.id,
    name: d.name,
    fileName: d.file_name,
    fileType: d.file_type,
    fileSize: d.file_size,
    rowCount: d.row_count,
    columnCount: d.column_count,
    createdAt: d.created_at,
  }));
}

export async function countDatasets(orgId: string): Promise<number> {
  const supabase = await createClient();
  const { count } = await supabase
    .from("datasets")
    .select("*", { count: "exact", head: true })
    .eq("org_id", orgId);
  return count ?? 0;
}

// RLS limits this to datasets in the user's workspaces; null means not found or no access.
export const getDataset = cache(async (id: string): Promise<Dataset | null> => {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const supabase = await createClient();
  const { data } = await supabase
    .from("datasets")
    .select("*, dataset_metrics(id, name, formula, format)")
    .eq("id", id)
    .maybeSingle();
  if (!data) return null;

  return {
    id: data.id,
    name: data.name,
    fileName: data.file_name,
    fileType: data.file_type,
    fileSize: data.file_size,
    rowCount: data.row_count,
    columnCount: data.column_count,
    createdAt: data.created_at,
    filePath: data.file_path,
    columns: data.columns as unknown as ColumnInfo[],
    preview: data.preview as unknown as Cell[][],
    createdBy: data.created_by,
    orgId: data.org_id,
    metrics: data.dataset_metrics.map((m) => ({ id: m.id, name: m.name, formula: m.formula, format: m.format as Metric["format"] })),
    analysis: isCurrentAnalysis(data.analysis) ? data.analysis : null,
  };
});

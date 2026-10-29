import "server-only";

import { cache } from "react";

import type { DataSource } from "@/lib/connectors/rules";
import type { Dashboard, DatasetOption, LayoutItem } from "@/lib/dashboards/types";
import { ANALYSIS_VERSION, type Analysis } from "@/lib/datasets/analyze";
import type { Cell, ColumnInfo } from "@/lib/datasets/parse";
import type { Metric, WidgetConfig } from "@/lib/query/engine";
import { createClient } from "@/lib/supabase/server";

export type Report = {
  dataset: DatasetOption & {
    orgId: string;
    rowCount: number;
    columnCount: number;
    fileSize: number;
    createdAt: string;
    preview: Cell[][];
    analysis: Analysis | null;
    metrics: (Metric & { id: string })[];
    source: DataSource;
    syncedAt: string | null;
    createdBy: string | null;
    inboundToken: string | null;
  };
  dashboard: Dashboard | null;
  chats: { id: string; title: string }[];
};

export type ReportSummary = {
  id: string;
  name: string;
  fileName: string;
  rowCount: number;
  columnCount: number;
  createdAt: string;
  headline: string | null;
  sourceKind: DataSource["kind"];
  syncedAt: string | null;
};

// Everything the report screen needs, in one round of queries. RLS scopes all of it.
export const getReport = cache(async (id: string): Promise<Report | null> => {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const supabase = await createClient();
  const [{ data: d }, { data: dash }, { data: chats }] = await Promise.all([
    supabase
      .from("datasets")
      .select("*, dataset_metrics(id, name, formula, format)")
      .eq("id", id)
      .maybeSingle(),
    supabase.from("dashboards").select("id, org_id, name, layout, widgets(id, dataset_id, config)").eq("dataset_id", id).maybeSingle(),
    supabase.from("chats").select("id, title").eq("dataset_id", id).order("updated_at", { ascending: false }).limit(30),
  ]);
  if (!d) return null;

  const analysis = d.analysis as unknown as Analysis | null;
  return {
    dataset: {
      id: d.id,
      orgId: d.org_id,
      name: d.name,
      filePath: d.file_path,
      fileName: d.file_name,
      rowCount: d.row_count,
      columnCount: d.column_count,
      fileSize: d.file_size,
      createdAt: d.created_at,
      columns: d.columns as unknown as ColumnInfo[],
      preview: d.preview as unknown as Cell[][],
      analysis: analysis?.version === ANALYSIS_VERSION ? analysis : null,
      metrics: d.dataset_metrics.map((m) => ({ id: m.id, name: m.name, formula: m.formula, format: m.format as Metric["format"] })),
      source: (d.source as unknown as DataSource) ?? { kind: "upload" },
      syncedAt: d.synced_at,
      createdBy: d.created_by,
      inboundToken: d.inbound_token,
    },
    dashboard: dash
      ? {
          id: dash.id,
          orgId: dash.org_id,
          name: dash.name,
          layout: dash.layout as unknown as LayoutItem[],
          widgets: dash.widgets.map((w) => ({ id: w.id, datasetId: w.dataset_id, config: w.config as unknown as WidgetConfig })),
        }
      : null,
    chats: chats ?? [],
  };
});

export async function listReports(orgId: string): Promise<ReportSummary[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("datasets")
    .select("id, name, file_name, row_count, column_count, created_at, analysis, source, synced_at")
    .eq("org_id", orgId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data.map((d) => {
    const analysis = d.analysis as unknown as Analysis | null;
    const top = analysis?.insights?.find((i) => i.kind === "trend" || i.kind === "top");
    return {
      id: d.id,
      name: d.name,
      fileName: d.file_name,
      rowCount: d.row_count,
      columnCount: d.column_count,
      createdAt: d.created_at,
      headline: top?.title ?? null,
      sourceKind: (d.source as unknown as DataSource | null)?.kind ?? "upload",
      syncedAt: d.synced_at,
    };
  });
}


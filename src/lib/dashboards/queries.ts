import "server-only";

import type { ColumnInfo } from "@/lib/datasets/parse";
import type { Metric, WidgetConfig } from "@/lib/query/engine";
import { createClient } from "@/lib/supabase/server";

export type LayoutItem = { i: string; x: number; y: number; w: number; h: number };

export type DashboardSummary = { id: string; name: string; widgetCount: number; updatedAt: string };

export type Widget = { id: string; datasetId: string | null; config: WidgetConfig };

export type Dashboard = { id: string; orgId: string; name: string; layout: LayoutItem[]; widgets: Widget[] };

export type DatasetOption = {
  id: string;
  name: string;
  filePath: string;
  fileName: string;
  columns: ColumnInfo[];
  metrics: (Metric & { id: string })[];
};

export async function listDashboards(orgId: string): Promise<DashboardSummary[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("dashboards")
    .select("id, name, updated_at, widgets(count)")
    .eq("org_id", orgId)
    .order("updated_at", { ascending: false });
  if (error) throw error;
  return data.map((d) => ({
    id: d.id,
    name: d.name,
    updatedAt: d.updated_at,
    widgetCount: d.widgets[0]?.count ?? 0,
  }));
}

export async function getDashboard(id: string): Promise<Dashboard | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const supabase = await createClient();
  const { data } = await supabase
    .from("dashboards")
    .select("id, org_id, name, layout, widgets(id, dataset_id, config)")
    .eq("id", id)
    .maybeSingle();
  if (!data) return null;
  return {
    id: data.id,
    orgId: data.org_id,
    name: data.name,
    layout: data.layout as unknown as LayoutItem[],
    widgets: data.widgets.map((w) => ({ id: w.id, datasetId: w.dataset_id, config: w.config as unknown as WidgetConfig })),
  };
}

// Datasets in the workspace with their columns and custom metrics, for widget pickers.
export async function listDatasetOptions(orgId: string): Promise<DatasetOption[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("datasets")
    .select("id, name, file_path, file_name, columns, dataset_metrics(id, name, formula, format)")
    .eq("org_id", orgId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data.map((d) => ({
    id: d.id,
    name: d.name,
    filePath: d.file_path,
    fileName: d.file_name,
    columns: d.columns as unknown as ColumnInfo[],
    metrics: d.dataset_metrics.map((m) => ({
      id: m.id,
      name: m.name,
      formula: m.formula,
      format: m.format as Metric["format"],
    })),
  }));
}

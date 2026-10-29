import type { ColumnInfo } from "@/lib/datasets/parse";
import type { Metric, WidgetConfig } from "@/lib/query/engine";

export type LayoutItem = { i: string; x: number; y: number; w: number; h: number };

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

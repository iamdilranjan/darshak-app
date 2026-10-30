import { BlocksIcon, DatabaseIcon, FileSpreadsheetIcon, MergeIcon, SheetIcon, type LucideIcon } from "lucide-react";

import type { IconTone } from "@/components/icon-tile";
import { appInfo } from "@/lib/connectors/apps/catalog";
import type { DataSource } from "@/lib/connectors/rules";

// How each kind of data source is named and drawn across the app.
export const SOURCE_INFO: Record<DataSource["kind"], { label: string; icon: LucideIcon; tone: IconTone }> = {
  upload: { label: "File", icon: FileSpreadsheetIcon, tone: "neutral" },
  gsheet: { label: "Google Sheets", icon: SheetIcon, tone: "neutral" },
  database: { label: "Database", icon: DatabaseIcon, tone: "neutral" },
  join: { label: "Joined reports", icon: MergeIcon, tone: "neutral" },
  app: { label: "App", icon: BlocksIcon, tone: "neutral" },
};

// For app sources, `app` names the app (Shopify, Razorpay…).
export const sourceInfo = (kind: string | undefined, app?: string) => {
  const info = SOURCE_INFO[(kind ?? "upload") as DataSource["kind"]] ?? SOURCE_INFO.upload;
  return kind === "app" && app ? { ...info, label: appInfo(app)?.name ?? info.label } : info;
};

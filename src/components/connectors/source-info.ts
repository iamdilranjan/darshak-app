import { DatabaseIcon, FileSpreadsheetIcon, MergeIcon, SheetIcon, type LucideIcon } from "lucide-react";

import type { IconTone } from "@/components/icon-tile";
import type { DataSource } from "@/lib/connectors/rules";

// How each kind of data source is named and drawn across the app.
export const SOURCE_INFO: Record<DataSource["kind"], { label: string; icon: LucideIcon; tone: IconTone }> = {
  upload: { label: "File", icon: FileSpreadsheetIcon, tone: "teal" },
  gsheet: { label: "Google Sheets", icon: SheetIcon, tone: "success" },
  database: { label: "Database", icon: DatabaseIcon, tone: "info" },
  join: { label: "Joined reports", icon: MergeIcon, tone: "indigo" },
};

export const sourceInfo = (kind: string | undefined) => SOURCE_INFO[(kind ?? "upload") as DataSource["kind"]] ?? SOURCE_INFO.upload;

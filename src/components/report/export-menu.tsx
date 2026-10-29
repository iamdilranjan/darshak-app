"use client";

import { ChevronDownIcon, DownloadIcon, FileSpreadsheetIcon, FileTextIcon, PrinterIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useTable, type DatasetRef } from "@/lib/datasets/use-table";
import { filterTable, type Filter, type Metric } from "@/lib/query/engine";
import { downloadSheet } from "@/lib/query/export";

// PDF of the report, or the (filtered) rows behind it as Excel / CSV.
export function ExportMenu({
  dataset,
  name,
  metrics,
  filters,
  disabled,
}: {
  dataset: DatasetRef;
  name: string;
  metrics: Metric[];
  filters: Filter[];
  disabled?: boolean;
}) {
  const state = useTable(dataset);

  const saveData = (format: "csv" | "xlsx") => {
    if (state.status !== "ready") return;
    const rows = filterTable(state.table, metrics, filters);
    downloadSheet(
      {
        headers: state.table.columns.map((c) => c.name),
        rows: rows.map((r) => r.map((v) => (v === null || typeof v === "number" ? v : String(v)))),
      },
      filters.length ? `${name}-filtered` : name,
      format,
    );
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="outline" disabled={disabled} />}>
        <DownloadIcon />
        Export
        <ChevronDownIcon className="opacity-60" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuItem onClick={() => window.print()}>
          <PrinterIcon />
          Report as PDF
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuLabel>{filters.length ? "Data with current filters" : "All data"}</DropdownMenuLabel>
          <DropdownMenuItem onClick={() => saveData("xlsx")} disabled={state.status !== "ready"}>
            <FileSpreadsheetIcon />
            Excel (.xlsx)
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => saveData("csv")} disabled={state.status !== "ready"}>
            <FileTextIcon />
            CSV
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

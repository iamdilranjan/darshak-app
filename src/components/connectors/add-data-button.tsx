"use client";

import { DatabaseIcon, PlusIcon, SheetIcon, UploadCloudIcon } from "lucide-react";
import { useState } from "react";

import { DatabaseDialog } from "@/components/connectors/database-dialog";
import { SheetDialog } from "@/components/connectors/sheet-dialog";
import { UploadDialog } from "@/components/datasets/upload-dialog";
import { IconTile, type IconTone } from "@/components/icon-tile";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

type Source = "file" | "sheet" | "database";

const SOURCES: { id: Source; icon: typeof UploadCloudIcon; tone: IconTone; title: string; text: string; badge?: string }[] = [
  { id: "file", icon: UploadCloudIcon, tone: "primary", title: "Upload a file", text: "CSV, Excel or JSON from your computer, up to 25 MB." },
  { id: "sheet", icon: SheetIcon, tone: "success", title: "Google Sheets", text: "Pick one or more tabs. Stays live — refreshes automatically.", badge: "Live" },
  { id: "database", icon: DatabaseIcon, tone: "info", title: "Database", text: "PostgreSQL or MySQL with a read-only SELECT query.", badge: "Live" },
];

// One entry point for new data: choose where it comes from, then that source's steps.
export function AddDataButton({ orgId, trigger }: { orgId: string; trigger?: React.ReactElement }) {
  const [picker, setPicker] = useState(false);
  const [source, setSource] = useState<Source | null>(null);

  const choose = (s: Source) => {
    setPicker(false);
    setSource(s);
  };
  const back = () => {
    setSource(null);
    setPicker(true);
  };
  const child = (s: Source) => ({
    trigger: null,
    open: source === s,
    onOpenChange: (open: boolean) => !open && setSource(null),
    onBack: back,
  });

  return (
    <>
      <Dialog open={picker} onOpenChange={setPicker}>
        <DialogTrigger
          render={
            trigger ?? (
              <Button>
                <PlusIcon />
                Add data
              </Button>
            )
          }
        />
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Where is your data?</DialogTitle>
            <DialogDescription>Each source becomes its own report with a summary, KPIs, charts and an AI analyst.</DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-2">
            {SOURCES.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => choose(s.id)}
                className="flex items-center gap-3 rounded-md border border-border bg-card p-3 text-left shadow-card transition-colors hover:border-primary/40 hover:bg-accent/30"
              >
                <IconTile icon={s.icon} tone={s.tone} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2 text-sm font-semibold text-foreground">
                    {s.title}
                    {s.badge && (
                      <span className="flex items-center gap-1 rounded bg-[#E8F9E8] px-1.5 py-0.5 text-[10px] font-medium text-[#179F14]">
                        <span className="size-1.5 rounded-full bg-[#179F14]" />
                        {s.badge}
                      </span>
                    )}
                  </span>
                  <span className="mt-0.5 block text-xs text-muted-foreground">{s.text}</span>
                </span>
              </button>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      <UploadDialog orgId={orgId} {...child("file")} />
      <SheetDialog orgId={orgId} {...child("sheet")} />
      <DatabaseDialog orgId={orgId} {...child("database")} />
    </>
  );
}

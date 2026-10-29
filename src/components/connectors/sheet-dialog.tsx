"use client";

import { Loader2Icon, SheetIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { sheetExportUrl } from "@/lib/connectors/rules";

export function SheetDialog({ orgId }: { orgId: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const valid = Boolean(sheetExportUrl(url));

  async function importSheet(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    const res = await fetch("/api/connectors", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "import-sheet", orgId, url, name }),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      setBusy(false);
      setError(body.error ?? "Import failed.");
      return;
    }
    router.push(`/app/reports/${body.datasetId}`);
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !busy && setOpen(next)}>
      <DialogTrigger render={<Button variant="outline" />}>
        <SheetIcon className="text-[#179F14]" />
        Google Sheets
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <form onSubmit={importSheet} className="flex flex-col gap-4">
          <DialogHeader>
            <DialogTitle>Import from Google Sheets</DialogTitle>
            <DialogDescription>
              Paste the sheet&apos;s link. It needs to be shared as <strong>Anyone with the link → Viewer</strong>. You can sync it
              later to pull in new rows.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-2">
            <Label htmlFor="sheet-url">Sheet link</Label>
            <Input
              id="sheet-url"
              required
              placeholder="https://docs.google.com/spreadsheets/d/…"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
            />
            {url && !valid && <p className="text-xs text-destructive">Paste a docs.google.com/spreadsheets link.</p>}
            <p className="text-xs text-muted-foreground">The tab open in the link is imported. The first row should be column names.</p>
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="sheet-name">Report name</Label>
            <Input id="sheet-name" maxLength={200} placeholder="e.g. Sales tracker" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          {error && <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}
          <DialogFooter>
            <Button type="submit" disabled={!valid || busy}>
              {busy && <Loader2Icon className="animate-spin" />}
              {busy ? "Importing…" : "Import sheet"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

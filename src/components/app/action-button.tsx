"use client";

import { CheckIcon, CopyIcon, Loader2Icon, RefreshCwIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

type Result = { error?: string };

// A button that runs a server action, optionally behind a confirm dialog, then refreshes the page.
export function ActionButton({
  run,
  children,
  confirm,
  variant = "outline",
  size = "sm",
  className,
}: {
  run: () => Promise<Result>;
  children: React.ReactNode;
  confirm?: { title: string; text: string; action: string };
  variant?: "outline" | "ghost" | "destructive" | "default";
  size?: "sm" | "default" | "icon";
  className?: string;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const go = () =>
    start(async () => {
      const res = await run();
      if (res.error) return setError(res.error);
      setError(null);
      setOpen(false);
      router.refresh();
    });

  const button = (
    <Button variant={variant} size={size} className={className} disabled={pending} onClick={confirm ? () => setOpen(true) : go}>
      {pending && !confirm ? <Loader2Icon className="animate-spin" /> : null}
      {children}
    </Button>
  );

  if (!confirm) {
    return (
      <span className="inline-flex flex-col items-end gap-1">
        {button}
        {error && <span className="text-xs text-destructive">{error}</span>}
      </span>
    );
  }

  return (
    <>
      {button}
      <Dialog open={open} onOpenChange={(o) => (setOpen(o), setError(null))}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{confirm.title}</DialogTitle>
            <DialogDescription>{confirm.text}</DialogDescription>
          </DialogHeader>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
            <Button variant="destructive" onClick={go} disabled={pending}>
              {pending && <Loader2Icon className="animate-spin" />}
              {confirm.action}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

export function CopyButton({ text, label = "Copy link" }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <Button
      variant="outline"
      size="sm"
      onClick={async () => {
        const value = text.startsWith("/") ? `${window.location.origin}${text}` : text;
        await navigator.clipboard.writeText(value);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      }}
    >
      {copied ? <CheckIcon /> : <CopyIcon />}
      {copied ? "Copied" : label}
    </Button>
  );
}

// Re-reads a connected report's source now.
export function SyncNowButton({ datasetId }: { datasetId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);

  const sync = async () => {
    setBusy(true);
    setNote(null);
    try {
      const res = await fetch("/api/connectors", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "sync", datasetId }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error ?? "Sync failed.");
      setNote({ ok: true, text: body.changed ? "Updated" : "No changes" });
      router.refresh();
    } catch (e) {
      setNote({ ok: false, text: e instanceof Error ? e.message : "Sync failed." });
    } finally {
      setBusy(false);
    }
  };

  return (
    <span className="inline-flex flex-col items-end gap-1">
      <Button variant="outline" size="sm" onClick={sync} disabled={busy}>
        {busy ? <Loader2Icon className="animate-spin" /> : <RefreshCwIcon />}
        Sync now
      </Button>
      {note && <span className={note.ok ? "text-xs text-[#179F14]" : "max-w-56 text-right text-xs text-destructive"}>{note.text}</span>}
    </span>
  );
}

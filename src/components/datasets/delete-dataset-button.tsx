"use client";

import { Loader2Icon, Trash2Icon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { createClient } from "@/lib/supabase/client";

export function DeleteDatasetButton({ id, name, filePath }: { id: string; name: string; filePath: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function remove() {
    setBusy(true);
    setError(null);
    const supabase = createClient();

    // Delete the row first: RLS decides whether this user may delete it.
    const { data, error: deleteError } = await supabase.from("datasets").delete().eq("id", id).select("id");
    if (deleteError || !data?.length) {
      setBusy(false);
      setError(deleteError?.message ?? "Only the uploader or a workspace admin can delete this report.");
      return;
    }
    await supabase.storage.from("datasets").remove([filePath]);

    router.replace("/app");
    router.refresh();
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !busy && setOpen(next)}>
      <DialogTrigger render={<Button variant="ghost" size="icon" aria-label="Delete report" title="Delete report" />}>
        <Trash2Icon />
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Delete this report?</DialogTitle>
          <DialogDescription>
            &ldquo;{name}&rdquo;, its file and its charts will be permanently deleted. This can&apos;t be undone.
          </DialogDescription>
        </DialogHeader>
        {error && (
          <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {error}
          </p>
        )}
        <DialogFooter>
          <DialogClose render={<Button variant="outline" disabled={busy} />}>Cancel</DialogClose>
          <Button variant="destructive" onClick={remove} disabled={busy}>
            {busy && <Loader2Icon className="animate-spin" />}
            Delete report
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

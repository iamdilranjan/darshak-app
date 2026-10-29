"use client";

import { BookmarkIcon, BookmarkPlusIcon, Loader2Icon, Trash2Icon } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import type { ReportFilters } from "@/components/report/filter-bar";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";
import type { Json } from "@/lib/supabase/database.types";

type View = { id: string; name: string; filters: ReportFilters; createdBy: string | null };

// Named filter sets for a report ("North, last quarter"), shared with the workspace.
export function SavedViews({
  datasetId,
  orgId,
  userId,
  canManage,
  value,
  onApply,
}: {
  datasetId: string;
  orgId: string;
  userId: string;
  canManage: boolean;
  value: ReportFilters;
  onApply: (filters: ReportFilters) => void;
}) {
  const supabase = useMemo(() => createClient(), []);
  const [views, setViews] = useState<View[]>([]);
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    supabase
      .from("saved_views")
      .select("id, name, filters, created_by")
      .eq("dataset_id", datasetId)
      .order("created_at")
      .then(({ data }) => {
        if (cancelled || !data) return;
        setViews(data.map((v) => ({ id: v.id, name: v.name, filters: v.filters as unknown as ReportFilters, createdBy: v.created_by })));
      });
    return () => {
      cancelled = true;
    };
  }, [supabase, datasetId]);

  async function save() {
    setBusy(true);
    const { data, error } = await supabase
      .from("saved_views")
      .insert({ org_id: orgId, dataset_id: datasetId, name: name.trim(), filters: value as unknown as NonNullable<Json> })
      .select("id, name, filters, created_by")
      .single();
    setBusy(false);
    if (error || !data) return setError(error?.message ?? "Couldn't save the view.");
    setViews((vs) => [...vs, { id: data.id, name: data.name, filters: value, createdBy: data.created_by }]);
    setSaving(false);
    setName("");
    setError(null);
  }

  async function remove(id: string) {
    const { error } = await supabase.from("saved_views").delete().eq("id", id);
    if (!error) setViews((vs) => vs.filter((v) => v.id !== id));
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="outline" size="sm" />}>
          <BookmarkIcon />
          Views{views.length ? ` (${views.length})` : ""}
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-64">
          <DropdownMenuGroup>
            <DropdownMenuLabel>Saved views</DropdownMenuLabel>
            {views.length === 0 && <p className="px-2 py-1.5 text-xs text-muted-foreground">Save the current filters to come back in one click.</p>}
            {views.map((v) => (
              <DropdownMenuItem key={v.id} onClick={() => onApply(v.filters)} className="group">
                <BookmarkIcon />
                <span className="min-w-0 flex-1 truncate">{v.name}</span>
                {(v.createdBy === userId || canManage) && (
                  <button
                    type="button"
                    aria-label={`Delete view ${v.name}`}
                    className="rounded p-0.5 text-muted-foreground opacity-0 group-hover:opacity-100 hover:text-destructive focus-visible:opacity-100"
                    onClick={(e) => {
                      e.stopPropagation();
                      remove(v.id);
                    }}
                  >
                    <Trash2Icon className="size-3.5" />
                  </button>
                )}
              </DropdownMenuItem>
            ))}
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => setSaving(true)}>
            <BookmarkPlusIcon />
            Save current view…
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={saving} onOpenChange={(o) => (setSaving(o), setError(null))}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Save this view</DialogTitle>
            <DialogDescription>Saves the date range, filters and comparison. Everyone in the workspace can use it.</DialogDescription>
          </DialogHeader>
          <form
            className="flex flex-col gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              save();
            }}
          >
            <Label htmlFor="view-name">Name</Label>
            <Input id="view-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="North region · last quarter" maxLength={80} autoFocus />
            {error && <p className="text-sm text-destructive">{error}</p>}
            <DialogFooter className="mt-2">
              <Button type="submit" disabled={busy || !name.trim()}>
                {busy && <Loader2Icon className="animate-spin" />}
                Save view
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}

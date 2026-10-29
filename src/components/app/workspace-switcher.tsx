"use client";

import { CheckIcon, ChevronsUpDownIcon, Loader2Icon, PlusIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { createWorkspace, switchWorkspace } from "@/app/app/actions";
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
import type { Workspace } from "@/lib/auth";
import { planOf } from "@/lib/plans";

export function WorkspaceSwitcher({ workspaces, currentId }: { workspaces: Workspace[]; currentId: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const current = workspaces.find((w) => w.id === currentId) ?? workspaces[0];

  const choose = (id: string) =>
    id !== currentId &&
    start(async () => {
      await switchWorkspace(id);
      router.push("/app");
      router.refresh();
    });

  const create = () =>
    start(async () => {
      const res = await createWorkspace(name);
      if (res.error) return setError(res.error);
      setCreating(false);
      setName("");
      router.push("/app");
      router.refresh();
    });

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger className="flex w-full items-center gap-2.5 rounded-md border border-sidebar-border bg-background p-2 text-left outline-none hover:bg-sidebar-accent/60 focus-visible:ring-2 focus-visible:ring-ring">
          <Initial name={current.name} />
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-sm font-medium text-foreground">{current.name}</span>
            <span className="text-xs text-muted-foreground capitalize">
              {current.role} · {planOf(current.plan).name}
            </span>
          </span>
          {pending ? <Loader2Icon className="size-4 animate-spin text-muted-foreground" /> : <ChevronsUpDownIcon className="size-4 text-muted-foreground" />}
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-60">
          <DropdownMenuGroup>
            <DropdownMenuLabel>Workspaces</DropdownMenuLabel>
            {workspaces.map((w) => (
              <DropdownMenuItem key={w.id} onClick={() => choose(w.id)}>
                <Initial name={w.name} small />
                <span className="min-w-0 flex-1 truncate">{w.name}</span>
                {w.id === current.id && <CheckIcon className="text-primary" />}
              </DropdownMenuItem>
            ))}
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => setCreating(true)}>
            <PlusIcon />
            New workspace
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={creating} onOpenChange={(o) => (setCreating(o), setError(null))}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>New workspace</DialogTitle>
            <DialogDescription>A separate space with its own reports, connections, team and plan — for example one per company or client.</DialogDescription>
          </DialogHeader>
          <form
            className="flex flex-col gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              create();
            }}
          >
            <Label htmlFor="ws-name">Name</Label>
            <Input id="ws-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Acme Traders" maxLength={100} autoFocus />
            {error && <p className="text-sm text-destructive">{error}</p>}
            <DialogFooter className="mt-2">
              <Button type="submit" disabled={pending || !name.trim()}>
                {pending && <Loader2Icon className="animate-spin" />}
                Create workspace
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}

function Initial({ name, small }: { name: string; small?: boolean }) {
  return (
    <span
      className={
        small
          ? "flex size-5 shrink-0 items-center justify-center rounded bg-[#0A0C0C] text-[10px] font-semibold text-white"
          : "flex size-8 shrink-0 items-center justify-center rounded-md bg-[#0A0C0C] text-sm font-semibold text-white"
      }
    >
      {name[0]?.toUpperCase()}
    </span>
  );
}

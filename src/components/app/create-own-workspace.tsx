"use client";

import { Loader2Icon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { createWorkspace } from "@/app/app/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

// A quiet secondary path on /welcome: start a workspace of your own instead of joining one.
export function CreateOwnWorkspace({ defaultName }: { defaultName: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(defaultName);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  if (!open) {
    return (
      <p className="text-center text-sm text-muted-foreground">
        Want to use Darshak on your own?{" "}
        <button type="button" onClick={() => setOpen(true)} className="font-medium text-primary hover:underline">
          Create your own workspace
        </button>
      </p>
    );
  }

  return (
    <form
      className="flex flex-col gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const res = await createWorkspace(name);
          if (res.error) return setError(res.error);
          router.push("/app");
          router.refresh();
        });
      }}
    >
      <label htmlFor="ws-name" className="text-xs font-medium text-muted-foreground">
        Workspace name
      </label>
      <div className="flex gap-2">
        <Input id="ws-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={100} autoFocus />
        <Button type="submit" disabled={pending || !name.trim()}>
          {pending && <Loader2Icon className="animate-spin" />}
          Create
        </Button>
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
    </form>
  );
}

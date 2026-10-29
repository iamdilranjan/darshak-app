"use client";

import { Loader2Icon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { acceptInvite } from "@/app/app/actions";
import { Button } from "@/components/ui/button";

export function AcceptInvite({ token }: { token: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="mt-6 flex w-full flex-col gap-2">
      <Button
        size="lg"
        className="h-11"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const res = await acceptInvite(token);
            if (res.error) return setError(res.error);
            router.push("/app");
            router.refresh();
          })
        }
      >
        {pending && <Loader2Icon className="animate-spin" />}
        Join workspace
      </Button>
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}

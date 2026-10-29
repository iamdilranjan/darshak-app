"use client";

import { CheckIcon, CopyIcon, Loader2Icon, MailIcon } from "lucide-react";
import { useState, useTransition } from "react";

import { setEmailUpdates } from "@/app/app/actions";
import { Button } from "@/components/ui/button";

// "Update by email": a secret address for this report. Email a CSV / Excel to it and
// the report's data is replaced — handy for daily exports from Tally or an ERP.
export function EmailUpdates({ datasetId, token: initial, domain }: { datasetId: string; token: string | null; domain: string | null }) {
  const [token, setToken] = useState(initial);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const address = token && domain ? `${token}@${domain}` : null;

  const toggle = (enabled: boolean) =>
    start(async () => {
      const res = await setEmailUpdates(datasetId, enabled);
      if (res.error) return setError(res.error);
      setError(null);
      setToken(res.token ?? null);
    });

  return (
    <div className="flex flex-col gap-2 rounded-md border border-border bg-muted/30 p-3">
      <div className="flex flex-wrap items-center gap-2">
        <MailIcon className="size-4 text-primary" />
        <p className="text-sm font-medium text-foreground">Update by email</p>
        <p className="text-xs text-muted-foreground">Email a CSV or Excel file to this report&apos;s address and its data is replaced.</p>
      </div>
      {!domain ? (
        <p className="text-xs text-muted-foreground">Not set up on the server yet (INBOUND_EMAIL_DOMAIN).</p>
      ) : address ? (
        <div className="flex flex-wrap items-center gap-2">
          <code className="rounded bg-card px-2 py-1 font-mono text-xs text-foreground">{address}</code>
          <Button
            variant="outline"
            size="sm"
            onClick={async () => {
              await navigator.clipboard.writeText(address);
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            }}
          >
            {copied ? <CheckIcon /> : <CopyIcon />}
            {copied ? "Copied" : "Copy"}
          </Button>
          <Button variant="ghost" size="sm" onClick={() => toggle(true)} disabled={pending} title="Old address stops working">
            New address
          </Button>
          <Button variant="ghost" size="sm" onClick={() => toggle(false)} disabled={pending}>
            Turn off
          </Button>
          <p className="w-full text-[11px] text-muted-foreground">Only emails from editors in this workspace are accepted. Keep the address private.</p>
        </div>
      ) : (
        <Button variant="outline" size="sm" className="w-fit" onClick={() => toggle(true)} disabled={pending}>
          {pending && <Loader2Icon className="animate-spin" />}
          Get an email address for this report
        </Button>
      )}
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}

"use client";

import { CheckIcon, CopyIcon, Loader2Icon, MailIcon, UserPlusIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { changeRole, inviteMember } from "@/app/app/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";

export const ROLE_TEXT = {
  owner: "Owner — everything, including billing",
  admin: "Admin — invite people, settings, AI key",
  member: "Member — add data, edit reports, share, AI",
  viewer: "Viewer — only views reports and asks the AI",
} as const;

type InvitableRole = "admin" | "member" | "viewer";

export function InviteForm({ orgId, workspaceName, full }: { orgId: string; workspaceName: string; full: boolean }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<InvitableRole>("member");
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<{ email: string; link: string; emailed: boolean; note?: string } | null>(null);
  const [copied, setCopied] = useState(false);

  const submit = () =>
    start(async () => {
      const res = await inviteMember({ orgId, email, role });
      if (res.error || !res.token) return setError(res.error ?? "Couldn't create the invite.");
      setError(null);
      setCreated({
        email: email.trim().toLowerCase(),
        link: `${window.location.origin}/invite/${res.token}`,
        emailed: Boolean(res.emailed),
        note: res.emailNote,
      });
      setEmail("");
      router.refresh();
    });

  const mail = created
    ? `mailto:${created.email}?subject=${encodeURIComponent(`Join ${workspaceName} on Darshak`)}&body=${encodeURIComponent(
        `Hi,\n\nI've invited you to our workspace "${workspaceName}" on Darshak, where we keep our business reports.\n\nOpen this link and sign in with ${created.email} to join:\n${created.link}\n\nThe link works for 7 days.`,
      )}`
    : "";

  return (
    <div className="flex flex-col gap-4">
      <form
        className="grid gap-3 sm:grid-cols-[1fr_200px_auto] sm:items-end"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="invite-email">Email</Label>
          <Input
            id="invite-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="colleague@company.com"
            disabled={full}
            required
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="invite-role">Role</Label>
          <NativeSelect id="invite-role" value={role} onChange={(e) => setRole(e.target.value as InvitableRole)} disabled={full}>
            <option value="member">Member</option>
            <option value="viewer">Viewer (view only)</option>
            <option value="admin">Admin</option>
          </NativeSelect>
        </div>
        <Button type="submit" disabled={pending || full || !email.trim()}>
          {pending ? <Loader2Icon className="animate-spin" /> : <UserPlusIcon />}
          Send invite
        </Button>
      </form>
      {error && <p className="text-sm text-destructive">{error}</p>}

      {created && (
        <div className="flex flex-col gap-2 rounded-md border border-border bg-[#F8FAFC] p-3 dark:bg-muted/40">
          <p className="text-sm font-medium text-foreground">
            {created.emailed ? `Invite emailed to ${created.email}` : `Invite ready for ${created.email}`}
          </p>
          <p className="text-xs text-muted-foreground">
            {created.emailed
              ? "They click the button in the email to sign in and join. You can also share this link. It works for 7 days."
              : `${created.note ?? "The email didn't go out."} Share this link (WhatsApp, email, Slack); they sign in with that email and join. It works for 7 days.`}
          </p>
          <div className="flex flex-wrap gap-2">
            <Input readOnly value={created.link} className="min-w-0 flex-1 font-mono text-xs" onFocus={(e) => e.target.select()} />
            <Button
              variant="outline"
              onClick={async () => {
                await navigator.clipboard.writeText(created.link);
                setCopied(true);
                setTimeout(() => setCopied(false), 1500);
              }}
            >
              {copied ? <CheckIcon /> : <CopyIcon />}
              {copied ? "Copied" : "Copy link"}
            </Button>
            <Button variant="outline" render={<a href={mail} />}>
              <MailIcon />
              Email it
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

export function RoleSelect({ orgId, userId, role }: { orgId: string; userId: string; role: InvitableRole }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <span className="inline-flex flex-col items-end gap-1">
      <NativeSelect
        aria-label="Role"
        className="w-32"
        value={role}
        disabled={pending}
        onChange={(e) =>
          start(async () => {
            const res = await changeRole({ orgId, userId, role: e.target.value as InvitableRole });
            setError(res.error ?? null);
            router.refresh();
          })
        }
      >
        <option value="admin">Admin</option>
        <option value="member">Member</option>
        <option value="viewer">Viewer</option>
      </NativeSelect>
      {error && <span className="text-xs text-destructive">{error}</span>}
    </span>
  );
}

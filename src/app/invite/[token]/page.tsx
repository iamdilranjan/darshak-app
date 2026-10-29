import { MailWarningIcon, UsersIcon } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { Logo } from "@/components/brand/logo";
import { AcceptInvite } from "@/components/app/accept-invite";
import { IconTile } from "@/components/icon-tile";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Join a workspace — Darshak" };

type Invite = { org_name: string; email: string; role: string; invited_by: string | null; expired: boolean };

export default function InvitePage({ params }: PageProps<"/invite/[token]">) {
  return (
    <div className="flex flex-1 flex-col items-center bg-muted/40 px-4 py-8">
      <Logo />
      <main className="mt-12 w-full max-w-md rounded-md border border-border bg-card p-6 text-center shadow-card">
        <Suspense fallback={<div className="h-48 animate-pulse rounded-md bg-muted" />}>
          <InviteContent params={params} />
        </Suspense>
      </main>
    </div>
  );
}

async function InviteContent({ params }: Pick<PageProps<"/invite/[token]">, "params">) {
  const { token } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(`/invite/${token}`)}`);

  const { data } = await supabase.rpc("get_invite", { p_token: token });
  const invite = data as Invite | null;

  if (!invite || invite.expired) {
    return (
      <Message icon={MailWarningIcon} title="This invite doesn't work any more">
        It may have expired or been cancelled. Ask the person who invited you to send a new link.
      </Message>
    );
  }

  const email = (user.email ?? "").toLowerCase();
  if (email !== invite.email) {
    return (
      <Message icon={MailWarningIcon} title="Different email">
        This invite is for <b className="text-foreground">{invite.email}</b>, but you&apos;re signed in as{" "}
        <b className="text-foreground">{email}</b>. Log out and sign in with {invite.email} to join.
        <form action="/auth/signout" method="post" className="mt-5">
          <Button type="submit" variant="outline">
            Log out
          </Button>
        </form>
      </Message>
    );
  }

  return (
    <div className="flex flex-col items-center">
      <IconTile icon={UsersIcon} tone="info" />
      <h1 className="mt-4 text-lg font-bold text-foreground">Join {invite.org_name}</h1>
      <p className="mt-1.5 text-sm text-muted-foreground">
        {invite.invited_by ?? "A teammate"} invited you as {invite.role === "admin" ? "an admin" : "a member"}. You&apos;ll see the
        workspace&apos;s reports and can ask the AI about them.
      </p>
      <AcceptInvite token={token} />
    </div>
  );
}

function Message({ icon, title, children }: { icon: typeof UsersIcon; title: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center">
      <IconTile icon={icon} tone="secondary" />
      <h1 className="mt-4 text-lg font-bold text-foreground">{title}</h1>
      <div className="mt-1.5 text-sm text-muted-foreground">{children}</div>
      <Link href="/app" className="mt-5 text-sm font-medium text-primary hover:underline">
        Go to my workspace
      </Link>
    </div>
  );
}

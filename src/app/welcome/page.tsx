import { MailIcon, UserXIcon } from "lucide-react";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { AcceptInvite } from "@/components/app/accept-invite";
import { CreateOwnWorkspace } from "@/components/app/create-own-workspace";
import { Logo } from "@/components/brand/logo";
import { IconTile } from "@/components/icon-tile";
import { Button } from "@/components/ui/button";
import { getWorkspaces } from "@/lib/auth";
import { roleLabel } from "@/lib/invite-roles";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Join a workspace — Darshak" };

// Where someone lands when they're signed in but not in any workspace: invited and not
// joined yet, or removed from the team they were in.
export default function WelcomePage() {
  return (
    <div className="flex flex-1 flex-col items-center bg-muted/40 px-4 py-8">
      <Logo />
      <main className="mt-12 w-full max-w-md rounded-md border border-border bg-card p-6 shadow-card">
        <Suspense fallback={<div className="skeleton h-48 rounded-md" />}>
          <Welcome />
        </Suspense>
      </main>
    </div>
  );
}

async function Welcome() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  if ((await getWorkspaces()).length > 0) redirect("/app");

  const { data } = await supabase.rpc("my_invites");
  const invites = data ?? [];
  const email = user.email ?? "";

  return (
    <div className="flex flex-col">
      {invites.length > 0 ? (
        <>
          <IconTile icon={MailIcon} tone="primary" />
          <h1 className="mt-4 text-lg font-bold text-foreground">
            {invites.length === 1 ? "You've been invited" : `You have ${invites.length} invites`}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">Join to see your team&apos;s reports.</p>
          <ul className="mt-5 flex flex-col gap-3">
            {invites.map((i) => (
              <li key={i.token} className="rounded-md border border-border p-4">
                <p className="text-sm font-semibold text-foreground">{i.org_name}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {i.invited_by ?? "A teammate"} invited you as {roleLabel(i.role)}
                </p>
                <AcceptInvite token={i.token} />
              </li>
            ))}
          </ul>
        </>
      ) : (
        <>
          <IconTile icon={UserXIcon} />
          <h1 className="mt-4 text-lg font-bold text-foreground">You&apos;re not in a workspace</h1>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
            If you were part of a team, you may have been removed, or your invite was cancelled. Ask the workspace owner to
            send a new invite to <b className="font-medium text-foreground">{email}</b>.
          </p>
        </>
      )}

      <div className="mt-6 border-t border-border pt-5">
        <CreateOwnWorkspace defaultName={`${email.split("@")[0]}'s workspace`} />
      </div>
      <form action="/auth/signout" method="post" className="mt-3 text-center">
        <Button type="submit" variant="link" size="sm" className="text-muted-foreground">
          Log out ({email})
        </Button>
      </form>
    </div>
  );
}

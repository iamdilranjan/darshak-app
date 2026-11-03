import { LogOutIcon, UserMinusIcon, UsersIcon, XIcon } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

import { removeMember, revokeInvite } from "@/app/app/actions";
import { ActionButton, CopyButton } from "@/components/app/action-button";
import { Meter } from "@/components/app/meter";
import { cardClass, PageHeader, pageClass } from "@/components/app/page-header";
import { Bone, ListSkeleton, Loading, PageHeaderSkeleton } from "@/components/app/skeletons";
import { InviteForm, RoleSelect } from "@/components/app/team-forms";
import { UserAvatar } from "@/components/app/user-menu";
import { getCurrentUser, getCurrentWorkspace, isManager } from "@/lib/auth";
import { ROLE_TEXT } from "@/lib/invite-roles";
import { planOf } from "@/lib/plans";
import { createClient } from "@/lib/supabase/server";
import { getTeam } from "@/lib/workspace";

export const metadata = { title: "Team — Darshak" };

const day = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

export default function TeamPage() {
  return (
    <div className={pageClass}>
      <Suspense fallback={<Loading><PageHeaderSkeleton action={false} /><Bone className="h-28 w-full rounded-md" /><ListSkeleton rows={3} avatar /></Loading>}>
        <Team />
      </Suspense>
    </div>
  );
}

async function Team() {
  const [user, workspace] = await Promise.all([getCurrentUser(), getCurrentWorkspace()]);
  const canManage = isManager(workspace.role);
  const supabase = await createClient();
  const [team, { data: invites }] = await Promise.all([
    getTeam(workspace.id),
    canManage
      ? supabase.from("invites").select("id, email, role, token, expires_at").eq("org_id", workspace.id).order("created_at", { ascending: false })
      : Promise.resolve({ data: [] }),
  ]);
  const plan = planOf(workspace.plan);
  const now = currentTime();
  const pending = (invites ?? []).filter((i) => Date.parse(i.expires_at) > now);
  const used = team.length + pending.length;
  const full = used >= plan.limits.members;

  return (
    <>
      <PageHeader
        icon={UsersIcon}
        title="Team"
        description={`People in ${workspace.name}. Everyone sees the same reports; AI chats stay private to each person.`}
      />

      {canManage && (
        <section className={`${cardClass} flex flex-col gap-4 p-4 sm:p-5`}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-foreground">Invite people</h2>
              <p className="text-xs text-muted-foreground">They get a link to join. If they don&apos;t have an account yet, they create one with that email.</p>
            </div>
            <Meter label={`People on ${plan.name}`} used={used} limit={plan.limits.members} className="w-48" />
          </div>
          {full && (
            <p className="rounded-md bg-[#FFF6E6] px-3 py-2 text-xs text-[#8A5700]">
              Your {plan.name} plan allows {plan.limits.members} people (pending invites count too).{" "}
              <Link href="/app/billing" className="font-medium underline underline-offset-2">
                Upgrade
              </Link>{" "}
              or cancel an invite to add someone.
            </p>
          )}
          <InviteForm orgId={workspace.id} workspaceName={workspace.name} full={full} />
        </section>
      )}

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-semibold text-foreground">Members ({team.length})</h2>
        <ul className={`${cardClass} divide-y divide-border`}>
          {team.map((m) => {
            const self = m.userId === user.id;
            return (
              <li key={m.userId} className="flex flex-wrap items-center gap-3 p-3">
                <UserAvatar name={m.name} avatarUrl={m.avatarUrl} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-foreground">
                    {m.name}
                    {self && <span className="ml-1.5 text-xs font-normal text-muted-foreground">(you)</span>}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {m.email} · joined {day(m.joinedAt)}
                  </p>
                </div>
                {canManage && m.role !== "owner" && !self ? (
                  <>
                    <RoleSelect orgId={workspace.id} userId={m.userId} role={m.role} />
                    <ActionButton
                      variant="ghost"
                      size="icon"
                      run={removeMember.bind(null, { orgId: workspace.id, userId: m.userId })}
                      confirm={{
                        title: `Remove ${m.name}?`,
                        text: `${m.name} loses access to ${workspace.name} right away. Reports they made stay in the workspace.`,
                        action: "Remove",
                      }}
                    >
                      <UserMinusIcon />
                      <span className="sr-only">Remove {m.name}</span>
                    </ActionButton>
                  </>
                ) : (
                  <span className="rounded bg-muted px-2 py-1 text-xs font-medium text-foreground capitalize" title={ROLE_TEXT[m.role]}>
                    {m.role}
                  </span>
                )}
                {self && m.role !== "owner" && (
                  <ActionButton
                    variant="ghost"
                    size="sm"
                    run={removeMember.bind(null, { orgId: workspace.id, userId: m.userId })}
                    confirm={{ title: `Leave ${workspace.name}?`, text: "You'll need a new invite to come back.", action: "Leave workspace" }}
                  >
                    <LogOutIcon />
                    Leave
                  </ActionButton>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      {canManage && (invites?.length ?? 0) > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-sm font-semibold text-foreground">Invites ({invites!.length})</h2>
          <ul className={`${cardClass} divide-y divide-border`}>
            {invites!.map((i) => {
              const expired = Date.parse(i.expires_at) <= now;
              return (
                <li key={i.id} className="flex flex-wrap items-center gap-3 p-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-foreground">{i.email}</p>
                    <p className="text-xs text-muted-foreground capitalize">
                      {i.role} ·{" "}
                      {expired ? <span className="text-destructive normal-case">Expired — invite again</span> : <span className="normal-case">expires {day(i.expires_at)}</span>}
                    </p>
                  </div>
                  {!expired && <CopyButton text={`/invite/${i.token}`} />}
                  <ActionButton variant="ghost" size="sm" run={revokeInvite.bind(null, i.id)}>
                    <XIcon />
                    {expired ? "Remove" : "Cancel"}
                  </ActionButton>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section className={`${cardClass} p-4 text-xs text-muted-foreground`}>
        <p className="mb-2 text-sm font-semibold text-foreground">Roles</p>
        <ul className="space-y-1">
          {Object.values(ROLE_TEXT).map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </section>
    </>
  );
}

// Request time (these pages render per request).
function currentTime() {
  return Date.now();
}

import { BotIcon, Building2Icon, SettingsIcon, UserIcon } from "lucide-react";
import { Suspense } from "react";

import { cardClass, PageHeader, pageClass } from "@/components/app/page-header";
import { FormCardSkeleton, Loading, PageHeaderSkeleton } from "@/components/app/skeletons";
import { AiKeyForm, WorkspaceForm } from "@/components/app/settings-forms";
import { UserAvatar } from "@/components/app/user-menu";
import { Button } from "@/components/ui/button";
import { getCurrentUser, getCurrentWorkspace, isManager } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Settings — Darshak" };

export default function SettingsPage() {
  return (
    <div className={pageClass}>
      <Suspense fallback={<Loading><PageHeaderSkeleton action={false} /><FormCardSkeleton /><FormCardSkeleton fields={1} /><FormCardSkeleton /></Loading>}>
        <Settings />
      </Suspense>
    </div>
  );
}

async function Settings() {
  const [user, workspace] = await Promise.all([getCurrentUser(), getCurrentWorkspace()]);
  const supabase = await createClient();
  const [{ data: org }, { data: ai }] = await Promise.all([
    supabase.from("organizations").select("name, ai_context").eq("id", workspace.id).single(),
    supabase.from("org_ai_settings").select("key_hint, model, groq_key_encrypted").eq("org_id", workspace.id).maybeSingle(),
  ]);
  const canEdit = isManager(workspace.role);

  return (
    <>
      <PageHeader icon={SettingsIcon} title="Settings" description={`Settings for ${workspace.name} and your account.`} />

      <Section icon={Building2Icon} title="Workspace" text="Name and what the AI should know about your business.">
        <WorkspaceForm orgId={workspace.id} name={org?.name ?? workspace.name} aiContext={org?.ai_context ?? ""} canEdit={canEdit} />
      </Section>

      <Section id="ai" icon={BotIcon} title="AI (Ask Darshak)" text="The Groq API key that powers answers for everyone in this workspace.">
        <AiKeyForm
          orgId={workspace.id}
          canEdit={canEdit}
          saved={ai?.groq_key_encrypted ? { hint: ai.key_hint, model: ai.model } : null}
          platform={Boolean(process.env.GROQ_API_KEY)}
        />
      </Section>

      <Section icon={UserIcon} title="Your account" text="You sign in with a one-time link sent to your email.">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <UserAvatar name={user.name} avatarUrl={user.avatarUrl} />
            <div>
              <p className="text-sm font-medium text-foreground">{user.name}</p>
              <p className="text-xs text-muted-foreground">{user.email}</p>
            </div>
          </div>
          <form action="/auth/signout" method="post">
            <Button type="submit" variant="outline">
              Log out
            </Button>
          </form>
        </div>
      </Section>
    </>
  );
}

function Section({
  id,
  icon: Icon,
  title,
  text,
  children,
}: {
  id?: string;
  icon: typeof SettingsIcon;
  title: string;
  text: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className={`${cardClass} scroll-mt-20 grid gap-4 p-4 sm:p-5 md:grid-cols-[240px_minmax(0,720px)] md:gap-x-10`}>
      <div>
        <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
          <Icon className="size-4 text-primary" />
          {title}
        </h2>
        <p className="mt-1 text-xs text-muted-foreground">{text}</p>
      </div>
      <div>{children}</div>
    </section>
  );
}

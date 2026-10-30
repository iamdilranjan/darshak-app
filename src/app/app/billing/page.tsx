import { CheckIcon, CreditCardIcon, MailIcon } from "lucide-react";
import { Suspense } from "react";

import { Meter } from "@/components/app/meter";
import { cardClass, PageHeader, pageClass } from "@/components/app/page-header";
import { CardGridSkeleton, Loading, PageHeaderSkeleton, StatTilesSkeleton } from "@/components/app/skeletons";
import { Button } from "@/components/ui/button";
import { getCurrentWorkspace } from "@/lib/auth";
import { PLANS, planOf } from "@/lib/plans";
import { cn } from "@/lib/utils";
import { getWorkspaceStats } from "@/lib/workspace";

export const metadata = { title: "Plan & billing — Darshak" };

const SALES_EMAIL = process.env.NEXT_PUBLIC_SALES_EMAIL || "dilranjan.connect@gmail.com";

export default function BillingPage() {
  return (
    <div className={pageClass}>
      <Suspense fallback={<Loading><PageHeaderSkeleton action={false} /><StatTilesSkeleton count={3} className="md:grid-cols-3" /><CardGridSkeleton count={3} /></Loading>}>
        <Billing />
      </Suspense>
    </div>
  );
}

async function Billing() {
  const workspace = await getCurrentWorkspace();
  const stats = await getWorkspaceStats(workspace.id);
  const current = planOf(workspace.plan);
  const isOwner = workspace.role === "owner";

  const request = (planName: string) =>
    `mailto:${SALES_EMAIL}?subject=${encodeURIComponent(`Upgrade ${workspace.name} to ${planName}`)}&body=${encodeURIComponent(
      `Hi,\n\nPlease upgrade our Darshak workspace "${workspace.name}" (ID ${workspace.id}) to the ${planName} plan.\n\nThanks`,
    )}`;

  return (
    <>
      <PageHeader icon={CreditCardIcon} title="Plan & billing" description={`${workspace.name} is on the ${current.name} plan.`} />

      <section className={`${cardClass} grid gap-5 p-4 sm:grid-cols-3 sm:p-5`}>
        <Meter label="Reports" used={stats.reports} limit={current.limits.reports} />
        <Meter label="People (incl. pending invites)" used={stats.members + stats.invites} limit={current.limits.members} />
        <Meter label="AI answers today (built-in AI)" used={stats.aiToday} limit={current.limits.aiDaily} />
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        {Object.values(PLANS).map((p) => {
          const isCurrent = p.id === current.id;
          const higher = Object.keys(PLANS).indexOf(p.id) > Object.keys(PLANS).indexOf(current.id);
          return (
            <div key={p.id} className={cn(cardClass, "flex flex-col gap-4 p-5", isCurrent && "border-primary ring-1 ring-primary")}>
              <div>
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-semibold text-foreground">{p.name}</h2>
                  {isCurrent && <span className="rounded bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary">Current plan</span>}
                  {p.id === "pro" && !isCurrent && <span className="rounded border border-[#3538CD]/20 bg-[#EAEDF7] px-2 py-0.5 text-[11px] font-medium text-[#3538CD]">Popular</span>}
                </div>
                <p className="mt-1 text-xs text-muted-foreground">{p.blurb}</p>
              </div>
              <p className="text-3xl font-bold tracking-tight text-foreground">
                {p.price}
                <span className="text-sm font-normal text-muted-foreground"> / month</span>
              </p>
              <ul className="flex flex-1 flex-col gap-2 text-sm">
                {p.features.map((f) => (
                  <li key={f} className="flex gap-2 text-foreground">
                    <CheckIcon className="mt-0.5 size-4 shrink-0 text-[#157F12]" />
                    {f}
                  </li>
                ))}
              </ul>
              {isCurrent ? (
                <Button variant="outline" disabled>
                  Your plan
                </Button>
              ) : higher ? (
                isOwner ? (
                  <Button render={<a href={request(p.name)} />}>
                    <MailIcon />
                    Upgrade to {p.name}
                  </Button>
                ) : (
                  <p className="text-center text-xs text-muted-foreground">Ask the workspace owner to upgrade.</p>
                )
              ) : (
                <Button variant="ghost" render={<a href={`mailto:${SALES_EMAIL}?subject=${encodeURIComponent(`Change plan for ${workspace.name}`)}`} />}>
                  Contact us to change
                </Button>
              )}
            </div>
          );
        })}
      </section>

      <p className="text-xs text-muted-foreground">
        Prices are per workspace, excluding GST. Online card/UPI payment is coming soon — for now, upgrade requests are handled by email
        within one working day. Using your own Groq key (Settings → AI) removes the daily AI limit on any plan.
      </p>
    </>
  );
}

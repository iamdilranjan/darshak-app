import { notFound } from "next/navigation";
import { Suspense } from "react";

import { SharedReport } from "@/components/report/shared-report";
import { SNAPSHOT_VERSION, type ShareSnapshot } from "@/lib/reports/share";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Shared report — Darshak", robots: { index: false, follow: false } };

export default function SharePage({ params }: PageProps<"/share/[token]">) {
  return (
    <Suspense fallback={<div className="mx-auto mt-10 h-96 w-full max-w-6xl animate-pulse rounded-md bg-muted" />}>
      <ShareContent params={params} />
    </Suspense>
  );
}

async function ShareContent({ params }: Pick<PageProps<"/share/[token]">, "params">) {
  const { token } = await params;
  if (!/^[0-9a-f]{64}$/.test(token)) notFound();

  // Works without login: the function only returns a snapshot for an exact, unexpired token.
  const supabase = await createClient();
  const { data } = await supabase.rpc("get_shared_report", { p_token: token });
  const snapshot = data as unknown as (ShareSnapshot & { shared_at: string; expires_at: string | null }) | null;
  if (!snapshot || snapshot.version !== SNAPSHOT_VERSION) notFound();

  return <SharedReport snapshot={snapshot} sharedAt={snapshot.shared_at} />;
}

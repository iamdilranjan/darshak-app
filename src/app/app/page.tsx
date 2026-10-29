import { redirect } from "next/navigation";
import { Suspense } from "react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Dashboard — Darshak" };

export default function AppHome() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-4 py-12">
      <Suspense fallback={<p className="text-sm text-muted-foreground">Loading...</p>}>
        <Workspaces />
      </Suspense>
    </main>
  );
}

// Reads the session, so it streams in behind the Suspense boundary.
async function Workspaces() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: memberships } = await supabase
    .from("members")
    .select("role, organizations (id, name)")
    .eq("user_id", user.id)
    .order("created_at");

  return (
    <>
      <header className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Welcome to Darshak</h1>
          <p className="text-sm text-muted-foreground">{user.email}</p>
        </div>
        <form action="/auth/signout" method="post">
          <Button variant="outline" type="submit">
            Log out
          </Button>
        </form>
      </header>

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-medium text-muted-foreground">Your workspaces</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {memberships?.map((membership) =>
            membership.organizations ? (
              <Card key={membership.organizations.id}>
                <CardHeader>
                  <CardTitle>{membership.organizations.name}</CardTitle>
                  <CardDescription className="capitalize">{membership.role}</CardDescription>
                </CardHeader>
              </Card>
            ) : null,
          )}
        </div>
      </section>
    </>
  );
}

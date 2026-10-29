"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";

type Status =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "sent"; email: string }
  | { kind: "error"; message: string };

export function LoginForm({ next, hasError }: { next: string; hasError: boolean }) {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<Status>(
    hasError ? { kind: "error", message: "Login fail ho gaya. Dobara try karein." } : { kind: "idle" },
  );

  const redirectTo = () =>
    `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`;

  async function signInWithEmail(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus({ kind: "loading" });
    const { error } = await createClient().auth.signInWithOtp({
      email,
      options: { emailRedirectTo: redirectTo() },
    });
    setStatus(error ? { kind: "error", message: error.message } : { kind: "sent", email });
  }

  async function signInWithGoogle() {
    setStatus({ kind: "loading" });
    const { error } = await createClient().auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: redirectTo() },
    });
    if (error) setStatus({ kind: "error", message: error.message });
  }

  if (status.kind === "sent") {
    return (
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>Email check karein</CardTitle>
          <CardDescription>
            {status.email} par login link bheja gaya hai. Link kholte hi aap login ho jayenge.
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  const loading = status.kind === "loading";

  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle>Darshak mein login karein</CardTitle>
        <CardDescription>Naya account bhi isi se ban jayega.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <Button variant="outline" onClick={signInWithGoogle} disabled={loading}>
          Continue with Google
        </Button>

        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          <span className="h-px flex-1 bg-border" />
          ya
          <span className="h-px flex-1 bg-border" />
        </div>

        <form onSubmit={signInWithEmail} className="flex flex-col gap-3">
          <div className="flex flex-col gap-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              required
              autoComplete="email"
              placeholder="you@company.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </div>
          <Button type="submit" disabled={loading}>
            {loading ? "Bhej rahe hain..." : "Email se login link bhejo"}
          </Button>
        </form>

        {status.kind === "error" && (
          <p role="alert" className="text-sm text-destructive">
            {status.message}
          </p>
        )}
      </CardContent>
    </Card>
  );
}

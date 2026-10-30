"use client";

import { ArrowRightIcon, Loader2Icon, MailCheckIcon } from "lucide-react";
import { useState } from "react";

import { createClient } from "@/lib/supabase/client";

type Status =
  | { kind: "idle" }
  | { kind: "loading"; via: "email" | "google" }
  | { kind: "sent"; email: string }
  | { kind: "error"; message: string };

// Supabase answers this way until Google is switched on under Authentication → Providers.
const friendly = (message: string) =>
  /provider is not enabled|unsupported provider/i.test(message)
    ? "Google sign-in isn't switched on yet. Please continue with your email for now."
    : message;

export function LoginForm({ next, hasError, googleReady }: { next: string; hasError: boolean; googleReady: boolean }) {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<Status>(
    hasError ? { kind: "error", message: "That sign-in link didn't work or has expired. Please request a new one." } : { kind: "idle" },
  );

  const redirectTo = () => `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`;

  async function signInWithEmail(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus({ kind: "loading", via: "email" });
    const { error } = await createClient().auth.signInWithOtp({ email, options: { emailRedirectTo: redirectTo() } });
    setStatus(error ? { kind: "error", message: friendly(error.message) } : { kind: "sent", email });
  }

  async function signInWithGoogle() {
    if (!googleReady) {
      setStatus({ kind: "error", message: "Google sign-in is coming soon. Please continue with your email for now." });
      return;
    }
    setStatus({ kind: "loading", via: "google" });
    const { error } = await createClient().auth.signInWithOAuth({ provider: "google", options: { redirectTo: redirectTo() } });
    if (error) setStatus({ kind: "error", message: friendly(error.message) });
  }

  if (status.kind === "sent") {
    return (
      <div className="flex flex-col items-start">
        <span className="flex size-12 items-center justify-center rounded-[8px] border border-[#E41F07]/20 bg-[#fce9e6] text-[#E41F07]">
          <MailCheckIcon className="size-6" />
        </span>
        <h1 className="mt-6 text-[26px] font-bold tracking-tight text-[#1F2020]">Check your inbox</h1>
        <p className="mt-2 text-[15px] leading-relaxed text-[#707070]">
          We sent a sign-in link to <span className="font-medium text-[#1F2020]">{status.email}</span>. Open it on this device to continue. It
          works for one hour.
        </p>
        <div className="mt-6 w-full rounded-[5px] border border-[#E2E8F0] bg-[#F7F8F9] px-4 py-3 text-sm text-[#707070]">
          Not there? Check Spam or Promotions, or wait a minute and try again.
        </div>
        <button type="button" onClick={() => setStatus({ kind: "idle" })} className="mt-5 text-sm font-medium text-[#E41F07] hover:underline">
          Use a different email
        </button>
      </div>
    );
  }

  const loading = status.kind === "loading";

  return (
    <div className="flex flex-col">
      <h1 className="text-[28px] font-bold tracking-tight text-[#1F2020]">Sign in to Darshak</h1>
      <p className="mt-1.5 text-[15px] text-[#707070]">New here? The same steps create your free account.</p>

      <button
        type="button"
        onClick={signInWithGoogle}
        disabled={loading}
        className="mt-8 inline-flex h-11 w-full items-center justify-center gap-2.5 rounded-[5px] border border-[#E2E8F0] bg-white text-[15px] font-medium text-[#1F2020] shadow-[0px_1px_2px_rgba(16,24,40,0.05)] transition-colors hover:bg-[#F7F8F9] disabled:opacity-60"
      >
        {status.kind === "loading" && status.via === "google" ? <Loader2Icon className="size-4 animate-spin" /> : <GoogleIcon />}
        Continue with Google
      </button>

      <div className="my-6 flex items-center gap-3 text-xs text-[#9D9D9D]">
        <span className="h-px flex-1 bg-[#E2E8F0]" />
        or use your email
        <span className="h-px flex-1 bg-[#E2E8F0]" />
      </div>

      <form onSubmit={signInWithEmail} className="flex flex-col gap-3">
        <label htmlFor="email" className="text-sm font-medium text-[#1F2020]">
          Work email
        </label>
        <input
          id="email"
          type="email"
          required
          autoComplete="email"
          placeholder="you@company.com"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className="h-11 w-full rounded-[5px] border border-[#E2E8F0] bg-white px-3.5 text-[15px] text-[#1F2020] outline-none placeholder:text-[#9D9D9D] focus:border-[#E41F07] focus:ring-3 focus:ring-[#E41F07]/15"
        />
        <button
          type="submit"
          disabled={loading}
          className="mt-1 inline-flex h-11 w-full items-center justify-center gap-2 rounded-[5px] bg-[#E41F07] text-[15px] font-medium text-white transition-colors hover:bg-[#c11a06] disabled:opacity-60"
        >
          {status.kind === "loading" && status.via === "email" ? <Loader2Icon className="size-4 animate-spin" /> : null}
          Email me a sign-in link
          {!loading && <ArrowRightIcon className="size-4" />}
        </button>
      </form>

      {status.kind === "error" && (
        <p role="alert" className="mt-4 rounded-[5px] border border-[#EF1E1E]/20 bg-[#fdecec] px-3.5 py-2.5 text-sm text-[#C81414]">
          {status.message}
        </p>
      )}

      <p className="mt-5 text-[13px] text-[#9D9D9D]">No password needed. We&apos;ll email you a secure link that signs you in.</p>
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-[18px]" aria-hidden="true">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1Z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23Z" />
      <path fill="#FBBC05" d="M5.84 14.1A6.6 6.6 0 0 1 5.5 12c0-.73.13-1.44.34-2.1V7.06H2.18A11 11 0 0 0 1 12c0 1.77.43 3.45 1.18 4.94l3.66-2.84Z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15A10.96 10.96 0 0 0 12 1 11 11 0 0 0 2.18 7.06l3.66 2.84C6.71 7.3 9.14 5.38 12 5.38Z" />
    </svg>
  );
}

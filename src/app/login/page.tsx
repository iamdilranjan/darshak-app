import { CheckIcon, SparklesIcon } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

import { LoginForm } from "./login-form";

import { Logo } from "@/components/brand/logo";
import { BrandLogo } from "@/components/connectors/brand-logo";
import { safeNextPath } from "@/lib/safe-next-path";

export const metadata = { title: "Sign in — Darshak" };

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <div className="grid min-h-svh flex-1 bg-white lg:grid-cols-[1fr_1.05fr]">
      <div className="flex flex-col px-5 py-6 sm:px-10">
        <div className="flex items-center justify-between">
          <Logo />
          <Link href="/" className="text-sm font-medium text-[#64748B] hover:text-[#0F172A]">
            ← Back to home
          </Link>
        </div>
        <main className="flex flex-1 items-center justify-center py-12">
          <div className="w-full max-w-[400px]">
            <Suspense>
              <LoginFormWithParams searchParams={searchParams} />
            </Suspense>
          </div>
        </main>
        <p className="text-center text-xs text-[#7C8698]">
          By continuing you agree to our{" "}
          <Link href="/terms" className="text-[#64748B] underline underline-offset-4 hover:text-[#0F172A]">
            Terms
          </Link>{" "}
          and{" "}
          <Link href="/privacy" className="text-[#64748B] underline underline-offset-4 hover:text-[#0F172A]">
            Privacy Policy
          </Link>
          .
        </p>
      </div>

      <aside className="relative hidden overflow-hidden border-l border-[#E2E8F0] bg-[#F3F4FC] lg:flex lg:flex-col lg:justify-center">
        <div
          aria-hidden="true"
          className="absolute inset-0 [background-image:radial-gradient(rgba(53,56,205,0.16)_1px,transparent_1px)] [background-size:16px_16px] [mask-image:linear-gradient(180deg,#000,transparent_85%)]"
        />
        <div className="relative mx-auto w-full max-w-[460px] px-10">
          <h2 className="text-[30px] leading-tight font-bold tracking-tight text-[#0F172A]">
            Your numbers, explained <span className="text-[#3538CD]">every morning</span>
          </h2>
          <p className="mt-3 text-[15px] leading-relaxed text-[#475569]">Connect your data once. Darshak builds the report and tells you what changed and why.</p>

          {/* A glimpse of the product (sample numbers). */}
          <div className="mt-8 flex flex-col gap-3">
            <div className="rounded-[8px] border border-[#E2E8F0] bg-white p-4 shadow-[0px_4.4px_12px_-1px_rgba(222,222,222,0.36)]">
              <div className="flex items-center gap-2.5">
                <BrandLogo brand="shopify" size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-[#0F172A]">Shopify orders</p>
                  <p className="text-xs text-[#7C8698]">Synced 2 min ago</p>
                </div>
                <span className="text-right">
                  <span className="block text-lg font-bold text-[#0F172A]">₹48.2L</span>
                  <span className="text-xs font-semibold text-[#139411]">▲ 12.4%</span>
                </span>
              </div>
              <div className="mt-3 flex h-12 items-end gap-1.5">
                {[42, 48, 45, 58, 62, 71, 68, 82].map((v, i) => (
                  <span key={i} className={i === 7 ? "flex-1 rounded-t-[2px] bg-[#3538CD]" : "flex-1 rounded-t-[2px] bg-[#C9CBF2]"} style={{ height: `${(v / 82) * 100}%` }} />
                ))}
              </div>
            </div>
            <div className="ml-8 rounded-[8px] border border-[#E2E8F0] bg-white p-4 shadow-[0px_4.4px_12px_-1px_rgba(222,222,222,0.36)]">
              <p className="flex items-center gap-1.5 text-xs font-medium text-[#3538CD]">
                <SparklesIcon className="size-3.5" />
                Darshak
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-[#0F172A]">
                Revenue rose <b>12.4%</b> this month. <b>West</b> led the growth; Bags are still below last month.
              </p>
            </div>
          </div>

          <ul className="mt-8 flex flex-col gap-2.5 text-sm text-[#0F172A]">
            {["Excel, Google Sheets, Tally, Shopify and more", "Ask in English, Hindi or Hinglish", "Daily summaries and alerts by email"].map((t) => (
              <li key={t} className="flex items-center gap-2.5">
                <span className="flex size-5 items-center justify-center rounded-full bg-white text-[#3538CD] ring-1 ring-[#3538CD]/20">
                  <CheckIcon className="size-3" />
                </span>
                {t}
              </li>
            ))}
          </ul>
        </div>
      </aside>
    </div>
  );
}

async function LoginFormWithParams({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  const params = await searchParams;
  const next = safeNextPath(typeof params.next === "string" ? params.next : null);

  return <LoginForm next={next} hasError={params.error === "auth" || params.error === "link"} googleReady={await googleEnabled()} />;
}

// Whether Google is switched on in Supabase (Authentication → Providers). Until it is,
// the button explains instead of sending people to an error page.
async function googleEnabled() {
  try {
    const res = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1/settings`, {
      headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY! },
      signal: AbortSignal.timeout(4000),
    });
    const settings = (await res.json()) as { external?: { google?: boolean } };
    return Boolean(settings.external?.google);
  } catch {
    return false;
  }
}

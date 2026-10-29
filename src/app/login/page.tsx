import { CheckCircle2Icon } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

import { LoginForm } from "./login-form";

import { Logo } from "@/components/brand/logo";
import { TypeOnce } from "@/components/motion/type-once";
import { safeNextPath } from "@/lib/safe-next-path";

export const metadata = { title: "Log in — Darshak" };

const highlights = [
  "Instant insights from CSV, Excel and JSON",
  "Ask questions about your data in plain English",
  "Dashboards and metrics customized to your team",
];

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <div className="grid flex-1 lg:grid-cols-2">
      <div className="flex flex-col bg-card px-4 py-6 sm:px-10">
        <Logo />
        <main className="flex flex-1 items-center justify-center py-12">
          <div className="w-full max-w-sm">
            <Suspense>
              <LoginFormWithParams searchParams={searchParams} />
            </Suspense>
          </div>
        </main>
        <p className="text-center text-xs text-muted-foreground">
          By continuing you agree to our{" "}
          <Link href="/terms" className="underline underline-offset-4 hover:text-foreground">
            Terms
          </Link>{" "}
          and{" "}
          <Link href="/privacy" className="underline underline-offset-4 hover:text-foreground">
            Privacy Policy
          </Link>
          .{" "}
          <Link href="/" className="underline-offset-4 hover:underline">
            Back to home
          </Link>
        </p>
      </div>

      <aside className="hidden flex-col justify-center bg-[#0A0C0C] p-12 text-white lg:flex">
        <div className="max-w-md">
          <span className="rounded-md bg-white/10 px-2.5 py-1 text-xs font-medium text-white/80">
            AI Business Analyst
          </span>
          <h2 className="mt-5 min-h-[2lh] text-3xl font-bold tracking-tight text-balance">
            <TypeOnce text="Turn your spreadsheets into answers." delay={400} speed={45} />
          </h2>
          <ul className="mt-8 flex flex-col gap-4 text-sm">
            {highlights.map((item, i) => (
              <li
                key={item}
                style={{ animationDelay: `${2200 + i * 150}ms` }}
                className="flex animate-fade-up items-start gap-3 text-white/80"
              >
                <CheckCircle2Icon className="mt-0.5 size-5 shrink-0 text-[#FFA201]" />
                {item}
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

  return <LoginForm next={next} hasError={params.error === "auth"} />;
}

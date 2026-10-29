import { CheckCircle2Icon } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

import { LoginForm } from "./login-form";

import { Logo } from "@/components/brand/logo";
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
      <div className="flex flex-col px-4 py-6 sm:px-10">
        <Logo />
        <main className="flex flex-1 items-center justify-center py-12">
          <div className="w-full max-w-sm">
            <Suspense>
              <LoginFormWithParams searchParams={searchParams} />
            </Suspense>
          </div>
        </main>
        <p className="text-center text-xs text-muted-foreground">
          <Link href="/" className="underline-offset-4 hover:underline">
            Back to home
          </Link>
        </p>
      </div>

      <aside className="relative hidden overflow-hidden bg-primary p-12 text-primary-foreground lg:flex lg:flex-col lg:justify-end">
        <div className="bg-grid pointer-events-none absolute inset-0 opacity-10" />
        <div className="pointer-events-none absolute -top-32 -right-32 size-96 rounded-full bg-white/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -left-16 size-96 rounded-full bg-chart-5/30 blur-3xl" />
        <div className="relative max-w-md">
          <h2 className="text-3xl font-semibold tracking-tight text-balance">
            Turn your spreadsheets into answers.
          </h2>
          <ul className="mt-8 flex flex-col gap-4">
            {highlights.map((item) => (
              <li key={item} className="flex items-start gap-3 text-primary-foreground/90">
                <CheckCircle2Icon className="mt-0.5 size-5 shrink-0" />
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

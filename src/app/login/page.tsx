import { Suspense } from "react";

import { LoginForm } from "./login-form";

import { safeNextPath } from "@/lib/safe-next-path";

export const metadata = { title: "Log in — Darshak" };

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-16">
      <Suspense>
        <LoginFormWithParams searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function LoginFormWithParams({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  const params = await searchParams;
  const next = safeNextPath(typeof params.next === "string" ? params.next : null);

  return <LoginForm next={next} hasError={params.error === "auth"} />;
}

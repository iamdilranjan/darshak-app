import Link from "next/link";

import { cn } from "@/lib/utils";

// A lowercase "d": a round lens on a stem, with an indigo point of insight.
// Ink tile in light mode, brand indigo in dark mode so it never sinks into the page.
export function LogoMark({ className, onDark }: { className?: string; onDark?: boolean }) {
  return (
    <svg viewBox="0 0 32 32" className={cn("size-8 shrink-0", className)} aria-hidden="true">
      <rect width="32" height="32" rx="8" className={onDark ? "fill-[#3538CD]" : "fill-[#0F172A] dark:fill-[#3538CD]"} />
      <circle cx="13" cy="18.5" r="5.8" fill="none" stroke="#fff" strokeWidth="3" />
      <rect x="19.3" y="6" width="3" height="18.3" rx="1.5" fill="#fff" />
      <circle cx="24.5" cy="8" r="2" className={onDark ? "fill-[#C9CBF2]" : "fill-[#8E91F7] dark:fill-[#C9CBF2]"} />
    </svg>
  );
}

export function Logo({ href = "/", className, onDark }: { href?: string; className?: string; onDark?: boolean }) {
  return (
    <Link
      href={href}
      aria-label="Darshak"
      className={cn("flex items-center gap-2.5 font-semibold tracking-tight", onDark ? "text-white" : "text-foreground", className)}
    >
      <LogoMark onDark={onDark} />
      <span className="text-lg font-bold tracking-[-0.02em]">darshak</span>
    </Link>
  );
}

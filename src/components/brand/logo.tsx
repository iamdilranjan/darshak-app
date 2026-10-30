import Link from "next/link";

import { cn } from "@/lib/utils";

// A "D" whose bowl holds rising bars: the data inside Darshak ("viewer").
// Dark tile in light mode, brand indigo in dark mode so it never sinks into the page.
export function LogoMark({ className, onDark }: { className?: string; onDark?: boolean }) {
  return (
    <svg viewBox="0 0 32 32" className={cn("size-8 shrink-0", className)} aria-hidden="true">
      <rect width="32" height="32" rx="8" className={onDark ? "fill-[#3538CD]" : "fill-[#0A0C0C] dark:fill-[#3538CD]"} />
      <path d="M8.5 7h7a9 9 0 0 1 0 18h-7z" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinejoin="round" />
      <rect x="11.6" y="17" width="2.6" height="5" rx="1.3" className={onDark ? "fill-white" : "fill-[#6D70F0] dark:fill-white"} />
      <rect x="15.4" y="13.5" width="2.6" height="8.5" rx="1.3" className={onDark ? "fill-white" : "fill-[#8E91F7] dark:fill-white"} />
      <rect x="19.2" y="10" width="2.6" height="12" rx="1.3" className={onDark ? "fill-white" : "fill-[#C9CBF2] dark:fill-white"} />
    </svg>
  );
}

export function Logo({ href = "/", className, onDark }: { href?: string; className?: string; onDark?: boolean }) {
  return (
    <Link href={href} className={cn("flex items-center gap-2.5 font-semibold tracking-tight", onDark ? "text-white" : "text-foreground", className)}>
      <LogoMark onDark={onDark} />
      <span className="text-lg font-bold tracking-[-0.02em]">Darshak</span>
    </Link>
  );
}

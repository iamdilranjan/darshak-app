"use client";

import { ArrowRightIcon, ChevronRightIcon, MenuIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

const links = [
  { id: "features", label: "Features" },
  { id: "integrations", label: "Integrations" },
  { id: "how-it-works", label: "How it works" },
  { id: "pricing", label: "Pricing" },
  { id: "faq", label: "FAQ" },
];

const lightButton =
  "inline-flex h-9 items-center justify-center gap-1.5 rounded-[5px] border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 text-sm font-medium text-[#0F172A] transition-colors hover:bg-[#F1F5F9]";
const primaryButton =
  "inline-flex h-9 items-center justify-center gap-1.5 rounded-[5px] bg-[#3538CD] px-3.5 text-sm font-medium text-white transition-colors hover:bg-[#2A2DA8]";

// Template-style topbar: logo, the page's sections in one grouped bar (the one in view is
// marked), and the two account actions. Gains a soft shadow once the page scrolls.
export function SiteHeader() {
  const onHome = usePathname() === "/";
  const [scrolled, setScrolled] = useState(false);
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Highlight the section currently in view (home page only).
  useEffect(() => {
    if (!onHome) return;
    const sections = links.map((l) => document.getElementById(l.id)).filter((s): s is HTMLElement => s !== null);
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible) setActive(visible.target.id);
      },
      { rootMargin: "-30% 0px -55% 0px", threshold: [0, 0.25, 0.5] },
    );
    sections.forEach((s) => observer.observe(s));
    return () => observer.disconnect();
  }, [onHome]);

  return (
    <header
      className={cn(
        "sticky top-0 z-40 border-b bg-white transition-shadow",
        scrolled ? "border-[#E2E8F0] shadow-[0px_4px_4px_0px_rgba(219,219,219,0.25)]" : "border-transparent",
      )}
    >
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-6 px-4 sm:px-6">
        <Logo />

        <nav aria-label="Main" className="mx-auto hidden items-center gap-0.5 rounded-[5px] border border-[#E2E8F0] bg-[#F8FAFC] p-1 md:flex">
          {links.map((l) => {
            const current = onHome && active === l.id;
            return (
              <Link
                key={l.id}
                href={`/#${l.id}`}
                aria-current={current ? "location" : undefined}
                className={cn(
                  "rounded-[4px] px-3 py-1.5 text-sm font-medium transition-colors",
                  current ? "bg-white text-[#0F172A] shadow-[0px_1px_2px_rgba(16,24,40,0.08)]" : "text-[#64748B] hover:text-[#0F172A]",
                )}
              >
                {l.label}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto hidden items-center gap-2 md:ml-0 md:flex">
          <Link href="/login" className={lightButton}>
            Log in
          </Link>
          <Link href="/login" className={primaryButton}>
            Get started free
            <ArrowRightIcon className="size-4" />
          </Link>
        </div>

        <Sheet>
          <SheetTrigger render={<Button variant="ghost" size="icon" className="ml-auto md:hidden" aria-label="Open menu" />}>
            <MenuIcon />
          </SheetTrigger>
          <SheetContent side="right" className="w-80 gap-0 p-0">
            <SheetTitle className="sr-only">Menu</SheetTitle>
            <div className="flex h-16 items-center border-b border-[#E2E8F0] px-5">
              <Logo />
            </div>
            <nav aria-label="Main" className="flex flex-col p-3">
              {links.map((l) => (
                <SheetClose
                  key={l.id}
                  render={<Link href={`/#${l.id}`} />}
                  nativeButton={false}
                  className="flex items-center justify-between rounded-[5px] px-3 py-3 text-[15px] font-medium text-[#0F172A] hover:bg-[#F8FAFC]"
                >
                  {l.label}
                  <ChevronRightIcon className="size-4 text-[#7C8698]" />
                </SheetClose>
              ))}
            </nav>
            <div className="mt-auto flex flex-col gap-2 border-t border-[#E2E8F0] p-5">
              <Link href="/login" className={cn(lightButton, "h-10")}>
                Log in
              </Link>
              <Link href="/login" className={cn(primaryButton, "h-10")}>
                Get started free
                <ArrowRightIcon className="size-4" />
              </Link>
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </header>
  );
}

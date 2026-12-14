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
  "inline-flex h-10 items-center justify-center gap-1.5 rounded-[6px] border border-[#E2E8F0] bg-white px-4 text-[15px] font-medium text-[#0F172A] transition-colors hover:bg-[#F8FAFC]";
const primaryButton =
  "inline-flex h-10 items-center justify-center gap-1.5 rounded-[6px] bg-[#3538CD] px-4 text-[15px] font-medium text-white transition-colors hover:bg-[#2A2DA8]";

// Topbar: logo, the page's sections as plain links (the one in view underlined), and the
// account actions. On the home page it sits on the hero's tint until the page scrolls,
// then turns white with a hairline.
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
        "sticky top-0 z-40 border-b transition-colors duration-200",
        scrolled || !onHome ? "border-[#E2E8F0] bg-white/95 backdrop-blur" : "border-transparent bg-[#F1F2FD]",
      )}
    >
      <div className="mx-auto flex h-[72px] w-full max-w-6xl items-center gap-8 px-4 sm:px-6">
        <Logo />

        <nav aria-label="Main" className="hidden h-full items-center gap-7 md:flex">
          {links.map((l) => {
            const current = onHome && active === l.id;
            return (
              <Link
                key={l.id}
                href={`/#${l.id}`}
                aria-current={current ? "location" : undefined}
                className={cn(
                  "relative flex h-full items-center text-[15px] font-medium transition-colors",
                  "after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:rounded-full after:transition-colors",
                  current ? "text-[#0F172A] after:bg-[#3538CD]" : "text-[#475569] after:bg-transparent hover:text-[#0F172A]",
                )}
              >
                {l.label}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto hidden items-center gap-5 md:flex">
          <Link href="/login" className="text-[15px] font-medium text-[#0F172A] transition-colors hover:text-[#3538CD]">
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

import Link from "next/link";
import { MenuIcon } from "lucide-react";

import { Logo } from "@/components/brand/logo";
import { Button, buttonVariants } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

const links = [
  { href: "/#features", label: "Features" },
  { href: "/#integrations", label: "Integrations" },
  { href: "/#automations", label: "Automations" },
  { href: "/#pricing", label: "Pricing" },
  { href: "/#faq", label: "FAQ" },
];

// "dark" sits over the landing page's dark hero: translucent, white text.
export function SiteHeader({ dark = false }: { dark?: boolean }) {
  return (
    <header
      className={cn(
        "sticky top-0 z-40 border-b backdrop-blur-xl",
        dark ? "border-white/10 bg-[#07080A]/75 text-white" : "border-border bg-card/90",
      )}
    >
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-6 px-4 sm:px-6">
        <Logo onDark={dark} />

        <nav className="hidden items-center gap-1 md:flex">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={cn("rounded-md px-3 py-2 text-sm font-medium transition-colors", dark ? "text-white/65 hover:text-white" : "text-muted-foreground hover:text-primary")}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          <Link href="/login" className={cn(buttonVariants({ variant: "ghost" }), dark && "text-white/80 hover:bg-white/10 hover:text-white")}>
            Log in
          </Link>
          <Link href="/login" className={buttonVariants()}>
            Get started free
          </Link>
        </div>

        <Sheet>
          <SheetTrigger render={<Button variant="ghost" size="icon" className={cn("md:hidden", dark && "text-white hover:bg-white/10")} aria-label="Open menu" />}>
            <MenuIcon />
          </SheetTrigger>
          <SheetContent side="right" className="w-72">
            <SheetTitle className="sr-only">Menu</SheetTitle>
            <nav className="mt-12 flex flex-col gap-1 px-4">
              {links.map((link) => (
                <Link key={link.href} href={link.href} className="rounded-md px-3 py-2.5 text-sm hover:bg-accent">
                  {link.label}
                </Link>
              ))}
              <Link href="/login" className={cn(buttonVariants({ variant: "outline" }), "mt-4")}>
                Log in
              </Link>
              <Link href="/login" className={cn(buttonVariants(), "mt-2")}>
                Get started free
              </Link>
            </nav>
          </SheetContent>
        </Sheet>
      </div>
    </header>
  );
}

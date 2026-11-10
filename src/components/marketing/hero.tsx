import Image from "next/image";
import Link from "next/link";
import { ArrowRightIcon } from "lucide-react";

import { BrandLogo } from "@/components/connectors/brand-logo";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import reportShot from "@/assets/landing/report.webp";

const sources = [
  { brand: "upload", name: "Excel" },
  { brand: "gsheet", name: "Google Sheets" },
  { brand: "tally", name: "Tally" },
  { brand: "zoho_books", name: "Zoho Books" },
  { brand: "shopify", name: "Shopify" },
  { brand: "woocommerce", name: "WooCommerce" },
  { brand: "razorpay", name: "Razorpay" },
  { brand: "google_analytics", name: "Google Analytics" },
  { brand: "postgres", name: "PostgreSQL" },
  { brand: "mysql", name: "MySQL" },
];

// Plain headline, then a real screenshot of a Darshak report (sample data).
export function Hero() {
  return (
    <section className="bg-white">
      <div className="mx-auto w-full max-w-6xl px-4 pt-16 sm:px-6 sm:pt-24">
        <div className="max-w-3xl">
          <h1 className="text-[38px] leading-[1.08] font-bold tracking-[-0.03em] text-[#0F172A] sm:text-[56px]">
            Know what changed in your business, and why.
          </h1>
          <p className="mt-6 max-w-2xl text-[17px] leading-relaxed text-[#475569]">
            Add your Excel, Tally, Shopify or database. Darshak turns it into a clear report, explains every change in plain language,
            and emails your team a summary each morning.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Link href="/login" className={cn(buttonVariants({ size: "lg" }), "h-11 rounded-[6px] px-5 text-[15px]")}>
              Start free
              <ArrowRightIcon />
            </Link>
            <p className="text-sm text-[#64748B] sm:ml-2">Free plan. No credit card.</p>
          </div>
        </div>

        <figure className="mt-14 sm:mt-16">
          <div className="overflow-hidden rounded-t-[10px] border border-b-0 border-[#E2E8F0] shadow-[0_-12px_40px_-24px_rgba(15,23,42,0.25)]">
            <Image
              src={reportShot}
              alt="A Darshak report: summary, insights, KPI cards and revenue over time"
              priority
              sizes="(min-width: 1152px) 1104px, 100vw"
              className="h-auto w-full"
            />
          </div>
          <figcaption className="sr-only">Screenshot of a Darshak report built from sample sales data.</figcaption>
        </figure>
      </div>

      <div id="integrations" className="scroll-mt-16 border-t border-[#E2E8F0]">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-5 px-4 py-10 sm:px-6 lg:flex-row lg:items-center lg:gap-10">
          <p className="shrink-0 text-sm font-medium text-[#0F172A]">Works with</p>
          <ul className="flex flex-wrap items-center gap-x-6 gap-y-3">
            {sources.map((s) => (
              <li key={s.name} className="flex items-center gap-2 text-sm text-[#475569]">
                <BrandLogo brand={s.brand} size="sm" className="size-6 border-0 bg-transparent [&_svg]:size-4" />
                {s.name}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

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

// Split hero on a flat indigo tint: words on the left, a real Darshak report (sample data)
// on the right, running off the edge.
export function Hero() {
  return (
    <section className="overflow-hidden bg-white">
      <div className="border-b border-[#E2E8F0] bg-[#F1F2FD]">
        <div className="mx-auto grid w-full max-w-6xl items-center gap-12 px-4 pt-14 pb-16 sm:px-6 lg:grid-cols-[1fr_1.15fr] lg:gap-10 lg:pt-20 lg:pb-24">
          <div>
            <h1 className="text-[42px] leading-[1.08] font-bold tracking-[-0.03em] text-[#0F172A] sm:text-[62px]">
              Know what changed in your business, and why.
            </h1>
            <p className="mt-5 max-w-xl text-[19px] leading-relaxed text-[#475569]">
              Add your Excel, Tally or Shopify data. Darshak builds the report and explains every change in plain language.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link href="/login" className={cn(buttonVariants({ size: "lg" }), "h-11 rounded-[6px] px-5 text-base")}>
                Start free
                <ArrowRightIcon />
              </Link>
              <p className="text-sm text-[#475569] sm:ml-2">Free plan. No credit card.</p>
            </div>
          </div>

          <figure>
            {/* The full report, wider than its column so it runs off the right edge on large screens. */}
            <div className="overflow-hidden rounded-[10px] border border-[#D6DAF5] bg-white shadow-[0_24px_60px_-28px_rgba(30,27,75,0.35)] lg:w-[135%]">
              <Image
                src={reportShot}
                alt="A Darshak report: summary, insights, KPI cards and revenue over time"
                priority
                sizes="(min-width: 1024px) 860px, 100vw"
                className="h-auto w-full"
              />
            </div>
            <figcaption className="sr-only">Screenshot of a Darshak report built from sample sales data.</figcaption>
          </figure>
        </div>
      </div>

      <div id="integrations" className="scroll-mt-16">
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

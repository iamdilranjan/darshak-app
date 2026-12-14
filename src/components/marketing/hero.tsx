import Image from "next/image";
import Link from "next/link";
import { ArrowRightIcon } from "lucide-react";

import { BrandLogo } from "@/components/connectors/brand-logo";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import kpiCard from "@/assets/landing/kpi-card.webp";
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

const facts = [
  { value: "10+", label: "data sources" },
  { value: "₹ L / Cr", label: "Indian number format" },
  { value: "Hinglish", label: "plus English and Hindi" },
];

// Split hero on a flat indigo tint: words on the left, the real product on the right
// (screenshots of a Darshak report with sample data), running off the edge.
export function Hero() {
  return (
    <section className="overflow-hidden bg-white">
      <div className="border-b border-[#E2E8F0] bg-[#F1F2FD]">
        <div className="mx-auto grid w-full max-w-6xl items-center gap-12 px-4 pt-14 pb-16 sm:px-6 lg:grid-cols-[1fr_1.15fr] lg:gap-10 lg:pt-20 lg:pb-24">
          <div>
            <p className="text-sm font-medium text-[#3538CD]">For businesses that run on Excel, Tally and Shopify</p>
            <h1 className="mt-4 text-[38px] leading-[1.08] font-bold tracking-[-0.03em] text-[#0F172A] sm:text-[52px]">
              Know what changed in your business, and why.
            </h1>
            <p className="mt-5 max-w-xl text-[17px] leading-relaxed text-[#475569]">
              Add your data once. Darshak builds the report, explains every change in plain language, and emails your team a summary each
              morning.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link href="/login" className={cn(buttonVariants({ size: "lg" }), "h-11 rounded-[6px] px-5 text-[15px]")}>
                Start free
                <ArrowRightIcon />
              </Link>
              <Link
                href="#how-it-works"
                className="inline-flex h-11 items-center justify-center rounded-[6px] border border-[#CBD0F3] bg-white px-5 text-[15px] font-medium text-[#0F172A] transition-colors hover:bg-[#F8FAFC]"
              >
                See how it works
              </Link>
            </div>
            <p className="mt-3 text-[13px] text-[#64748B]">Free plan. No credit card.</p>

            <dl className="mt-10 grid max-w-lg grid-cols-3 divide-x divide-[#D6DAF5] border-t border-[#D6DAF5] pt-6">
              {facts.map((f) => (
                <div key={f.label} className="px-4 first:pl-0">
                  <dt className="sr-only">{f.label}</dt>
                  <dd className="text-xl font-bold tracking-tight text-[#0F172A]">{f.value}</dd>
                  <dd className="mt-1 text-xs leading-snug text-[#64748B]">{f.label}</dd>
                </div>
              ))}
            </dl>
          </div>

          <figure className="relative">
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
            {/* One KPI card from the same report, lifted forward. */}
            <div className="absolute -bottom-8 -left-4 hidden w-[46%] overflow-hidden rounded-[10px] border border-[#E2E8F0] bg-white shadow-[0_18px_40px_-16px_rgba(15,23,42,0.35)] sm:block lg:-left-10">
              <Image src={kpiCard} alt="" sizes="320px" className="h-auto w-full" />
            </div>
            <figcaption className="sr-only">Screenshots of a Darshak report built from sample sales data.</figcaption>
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

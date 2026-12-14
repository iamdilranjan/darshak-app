import Link from "next/link";
import {
  ArrowRightIcon,
  CheckIcon,
} from "lucide-react";

import { ProductTour } from "@/components/marketing/product-tour";
import { Hero } from "@/components/marketing/hero";
import { SiteFooter } from "@/components/marketing/site-footer";
import { SiteHeader } from "@/components/marketing/site-header";
import { TCard } from "@/components/marketing/template-ui";
import { Reveal } from "@/components/motion/reveal";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { PLANS } from "@/lib/plans";
import { cn } from "@/lib/utils";

const plans = Object.values(PLANS);
// One line per difference; true shows a tick.
const pricingRows: { label: string; value: (p: (typeof plans)[number]) => string | true }[] = [
  { label: "Reports", value: (p) => p.limits.reports.toLocaleString("en-IN") },
  { label: "People in the workspace", value: (p) => p.limits.members.toLocaleString("en-IN") },
  { label: "AI answers a day", value: (p) => p.limits.aiDaily.toLocaleString("en-IN") },
  { label: "Files, Sheets, databases and apps", value: () => true },
  { label: "Automations and alerts", value: () => true },
  { label: "Share links and PDF export", value: () => true },
  { label: "Support", value: (p) => (p.id === "free" ? "Email" : p.id === "pro" ? "Priority email" : "Onboarding help") },
];

const faqs = [
  { q: "Do I need to know SQL, formulas or coding?", a: "No. Add your data and ask in plain English, Hindi or Hinglish. Every chart shows the calculation behind it, so you can check it." },
  {
    q: "Which data can I connect?",
    a: "Excel, CSV and JSON files; Google Sheets (pick the tabs); PostgreSQL and MySQL; and Shopify, WooCommerce, Razorpay, Zoho Books, Google Analytics and Tally. Connected reports refresh on their own.",
  },
  { q: "Does it work with Tally?", a: "Yes. Connect TallyPrime to pull vouchers and ledgers, or export any Tally report to Excel and upload it — or email it to your report's address." },
  { q: "Can reports come to my email automatically?", a: "Yes. Automations send a summary with KPIs and an AI note daily, weekly or monthly, and alerts when a number crosses a limit or moves sharply." },
  {
    q: "Is my data safe?",
    a: "Each workspace is isolated at the database level, keys are encrypted, connections are read-only, and shared links show only the charts you chose — never the raw file.",
  },
  {
    q: "How much does it cost?",
    a: `Start free with ${PLANS.free.limits.reports} reports. Pro is ${PLANS.pro.price}/month and Business ${PLANS.business.price}/month per workspace. Your own AI key removes the daily AI limit on any plan.`,
  },
];

const heading = "text-[#0F172A]";
const body = "text-[#475569]";
const section = "mx-auto w-full max-w-6xl px-4 sm:px-6";

export default function Home() {
  return (
    <div className="marketing-page flex flex-1 flex-col bg-[#F8FAFC]">
      <SiteHeader />
      <main className="flex-1">
        <Hero />
        <Features />
        <HowItWorks />
        <Pricing />
        <Faq />
        <Cta />
      </main>
      <SiteFooter />
    </div>
  );
}

// Every section opens the same way: a small label, the title, one line of context.
function SectionHeading({ eyebrow, title, text, className }: { eyebrow: string; title: string; text: string; className?: string }) {
  return (
    <div className={cn("flex max-w-2xl flex-col items-start", className)}>
      <p className="text-sm font-semibold tracking-wide text-[#3538CD] uppercase">{eyebrow}</p>
      <h2 className={cn("mt-3 text-[34px] leading-[1.1] font-bold tracking-[-0.025em] sm:text-[44px]", heading)}>{title}</h2>
      <p className={cn("mt-3 text-[17px] leading-relaxed", body)}>{text}</p>
    </div>
  );
}

// Sections alternate grey (the page) and white (banded with hairlines), all with the same padding.
const band = "scroll-mt-16 border-y border-[#E2E8F0] bg-white";
const pad = "py-20";

function Features() {
  return (
    <section id="features" className="scroll-mt-16">
      <div className={cn(section, pad)}>
        <SectionHeading
          eyebrow="Product"
          title="Everything you'd ask an analyst for"
          text="These are real Darshak screens, shown with sample sales data."
        />
        <ProductTour />
      </div>
    </section>
  );
}

function HowItWorks() {
  const steps = [
    { n: "1", title: "Add your data", text: "Upload Excel or CSV, or connect Google Sheets, Tally, Shopify, Razorpay, Zoho or a database.", proof: "sales_2026.xlsx · 12,480 rows" },
    { n: "2", title: "Get the report", text: "Summary, KPIs with change, charts and a forecast are built for you — no setup.", proof: "Report ready in 6 seconds" },
    { n: "3", title: "Ask, automate, share", text: "Ask the AI, schedule summaries and alerts, share a link or a PDF with your team.", proof: "Summary emailed · 9:00 AM" },
  ];
  return (
    <section id="how-it-works" className={band}>
      <div className={cn(section, pad)}>
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <SectionHeading
            eyebrow="How it works"
            title="From spreadsheet to decision in three steps"
            text="No setup and no data team. If you can open Excel, you can use Darshak."
          />
          <Link href="/login" className="inline-flex items-center gap-1.5 text-sm font-medium text-[#3538CD] hover:underline">
            Try it with your data
            <ArrowRightIcon className="size-4" />
          </Link>
        </div>
        {/* A timeline: numbered stops on one line (a vertical line on phones). */}
        <ol className="relative mt-12 grid gap-10 md:grid-cols-3 md:gap-8">
          <span aria-hidden="true" className="absolute top-5 bottom-5 left-5 w-px bg-[#E2E8F0] md:top-5 md:right-[calc(33.333%-2.6rem)] md:bottom-auto md:left-5 md:h-px md:w-auto" />
          {steps.map((s, i) => (
            <li key={s.n} className="relative pl-16 md:pl-0">
              <Reveal delay={i * 100}>
                <span
                  className={cn(
                    "absolute top-0 left-0 flex size-10 items-center justify-center rounded-full border text-sm font-semibold ring-[6px] ring-white md:relative",
                    i === steps.length - 1 ? "border-[#3538CD] bg-[#3538CD] text-white" : "border-[#C9CBF2] bg-white text-[#3538CD]",
                  )}
                >
                  {s.n}
                </span>
                <h3 className={cn("text-lg font-semibold md:mt-6", heading)}>{s.title}</h3>
                <p className="mt-1.5 max-w-xs text-sm leading-relaxed text-[#475569]">{s.text}</p>
                <p className="mt-4 inline-flex items-center gap-2 rounded-[5px] border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5 text-sm text-[#0F172A]">
                  <CheckIcon className="size-3.5 shrink-0 text-[#139411]" />
                  {s.proof}
                </p>
              </Reveal>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function Pricing() {
  return (
    <section id="pricing" className="scroll-mt-16">
      <div className={cn(section, pad)}>
        <SectionHeading
          eyebrow="Pricing"
          title="Simple plans for every stage"
          text="Per workspace, billed monthly. Prices exclude GST. Start free, no card needed."
        />
        <Reveal>
          <TCard className="mt-12 overflow-x-auto">
            <table className="w-full min-w-[680px] border-collapse text-sm">
              <caption className="sr-only">Darshak plans compared</caption>
              <thead>
                <tr>
                  <th scope="col" className="w-[28%] px-6 pt-6 pb-5 text-left align-bottom font-normal">
                    <span className="text-xs font-medium text-[#475569]">Prices per workspace, per month</span>
                  </th>
                  {plans.map((p) => (
                    <th
                      key={p.id}
                      scope="col"
                      className={cn("relative px-6 pt-6 pb-5 text-left align-top font-normal", p.id === "pro" && "bg-[#F5F6FD]")}
                    >
                      {p.id === "pro" && <span aria-hidden="true" className="absolute inset-x-0 top-0 h-[3px] bg-[#3538CD]" />}
                      <span className="flex items-center gap-2">
                        <span className={cn("text-base font-semibold", heading)}>{p.name}</span>
                        {p.id === "pro" && <span className="rounded-[4px] bg-[#3538CD] px-1.5 py-0.5 text-[10px] font-semibold text-white">Popular</span>}
                      </span>
                      <span className="mt-1 block min-h-10 text-sm leading-snug text-[#475569]">{p.blurb}</span>
                      <span className={cn("mt-3 block text-[34px] font-bold tracking-tight", heading)}>
                        {p.price}
                        <span className="text-sm font-normal text-[#475569]"> / month</span>
                      </span>
                      <Link
                        href="/login"
                        className={cn(
                          "mt-4 inline-flex h-10 w-full items-center justify-center rounded-[5px] text-sm font-medium transition-colors",
                          p.id === "pro" ? "bg-[#3538CD] text-white hover:bg-[#2A2DA8]" : "border border-[#E2E8F0] bg-white text-[#0F172A] hover:bg-[#F1F5F9]",
                        )}
                      >
                        {p.id === "free" ? "Start free" : `Choose ${p.name}`}
                      </Link>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {pricingRows.map((row) => (
                  <tr key={row.label} className="border-t border-[#E2E8F0]">
                    <th scope="row" className="px-6 py-3.5 text-left font-normal text-[#334155]">
                      {row.label}
                    </th>
                    {plans.map((p) => {
                      const v = row.value(p);
                      return (
                        <td key={p.id} className={cn("px-6 py-3.5", p.id === "pro" && "bg-[#F5F6FD]")}>
                          {v === true ? (
                            <CheckIcon className="size-4 text-[#3538CD]" aria-label="Included" />
                          ) : (
                            <span className={cn("font-medium", heading)}>{v}</span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </TCard>
        </Reveal>
      </div>
    </section>
  );
}

function Faq() {
  return (
    <section id="faq" className={band}>
      <div className={cn(section, pad, "grid gap-10 lg:grid-cols-[1fr_1.5fr]")}>
        <SectionHeading eyebrow="FAQ" title="Questions, answered" text="Can't find what you're looking for? Write to us and we'll reply within a day." />
        <TCard className="px-5">
          <Accordion className="w-full">
            {faqs.map((f) => (
              <AccordionItem key={f.q} value={f.q}>
                <AccordionTrigger className="py-4 text-left text-[17px] font-medium text-[#0F172A]">{f.q}</AccordionTrigger>
                <AccordionContent className="text-sm leading-relaxed text-[#475569]">{f.a}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </TCard>
      </div>
    </section>
  );
}

function Cta() {
  return (
    <section>
      <div className={cn(section, pad)}>
        <Reveal>
          <div className="relative flex flex-col items-start justify-between gap-6 overflow-hidden rounded-[8px] bg-[#3538CD] px-6 py-10 text-white sm:px-10 md:flex-row md:items-center">
            <div className="relative">
              <h2 className="text-2xl font-bold tracking-tight sm:text-[34px]">Start understanding your business today</h2>
              <p className="mt-1.5 text-sm text-white/80">Free workspace in under a minute. No credit card, no setup, no data team.</p>
            </div>
            <Link href="/login" className="relative inline-flex h-11 shrink-0 items-center gap-2 rounded-[5px] bg-white px-6 text-sm font-semibold text-[#3538CD] transition-colors hover:bg-[#F3F4FC]">
              Get started free
              <ArrowRightIcon />
            </Link>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

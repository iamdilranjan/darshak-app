import Link from "next/link";
import {
  ArrowRightIcon,
  CheckIcon,
  DatabaseIcon,
  EyeIcon,
  KeyRoundIcon,
  LanguagesIcon,
  LockIcon,
  PlayIcon,
  ShieldCheckIcon,
} from "lucide-react";

import { BrandLogo } from "@/components/connectors/brand-logo";
import { FeatureTabs } from "@/components/marketing/feature-tabs";
import { ProductPreview } from "@/components/marketing/product-preview";
import { SiteFooter } from "@/components/marketing/site-footer";
import { SiteHeader } from "@/components/marketing/site-header";
import { IconBox, TCard, TCardHeader } from "@/components/marketing/template-ui";
import { Reveal } from "@/components/motion/reveal";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { buttonVariants } from "@/components/ui/button";
import { PLANS } from "@/lib/plans";
import { cn } from "@/lib/utils";

const integrations: { brand: string; name: string; kind: string }[] = [
  { brand: "upload", name: "Excel & CSV", kind: "File" },
  { brand: "gsheet", name: "Google Sheets", kind: "Live" },
  { brand: "tally", name: "Tally", kind: "Accounting" },
  { brand: "zoho_books", name: "Zoho Books", kind: "Accounting" },
  { brand: "shopify", name: "Shopify", kind: "Store" },
  { brand: "woocommerce", name: "WooCommerce", kind: "Store" },
  { brand: "razorpay", name: "Razorpay", kind: "Payments" },
  { brand: "google_analytics", name: "Google Analytics", kind: "Website" },
  { brand: "postgres", name: "PostgreSQL", kind: "Database" },
  { brand: "mysql", name: "MySQL", kind: "Database" },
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

const heading = "text-[#1F2020]";
const body = "text-[#707070]";
const section = "mx-auto w-full max-w-6xl px-4 sm:px-6";

export default function Home() {
  return (
    <div className="flex flex-1 flex-col bg-[#F7F8F9]">
      <SiteHeader />
      <main className="flex-1">
        <Hero />
        <Sources />
        <Features />
        <HowItWorks />
        <Pricing />
        <Security />
        <Faq />
        <Cta />
      </main>
      <SiteFooter />
    </div>
  );
}

function SectionTitle({ title, text, center = true }: { title: string; text: string; center?: boolean }) {
  return (
    <Reveal className={cn("flex max-w-2xl flex-col gap-3", center ? "mx-auto items-center text-center" : "items-start")}>
      <h2 className={cn("text-[28px] leading-tight font-bold tracking-tight sm:text-[32px]", heading)}>{title}</h2>
      <p className={cn("text-[15px] leading-relaxed", body)}>{text}</p>
    </Reveal>
  );
}

function Hero() {
  return (
    <section className="border-b border-[#E2E8F0] bg-white">
      <div className={cn(section, "grid items-center gap-12 py-14 lg:grid-cols-[1fr_1.15fr] lg:py-20")}>
        <div className="flex flex-col items-start">
          <h1 style={{ animationDelay: "80ms" }} className={cn("animate-fade-up text-4xl leading-[1.12] font-bold tracking-tight sm:text-[46px]", heading)}>
            Know what changed in your business — <span className="text-[#E41F07]">and why</span>
          </h1>
          <p style={{ animationDelay: "160ms" }} className={cn("mt-5 max-w-lg animate-fade-up text-base leading-relaxed", body)}>
            Connect Excel, Tally, Shopify or your database. Darshak builds the report, explains every change in plain language, and sends
            your team a summary every morning.
          </p>
          <div style={{ animationDelay: "240ms" }} className="mt-8 flex w-full animate-fade-up flex-col gap-3 sm:w-auto sm:flex-row">
            <Link href="/login" className={cn(buttonVariants({ size: "lg" }), "h-11 rounded-[5px] px-5")}>
              Start free
              <ArrowRightIcon />
            </Link>
            <Link
              href="#how-it-works"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-[5px] border border-[#E8E8E8] bg-[#F7F8F9] px-5 text-sm font-medium text-[#1F2020] transition-colors hover:bg-[#EEF2F6]"
            >
              <PlayIcon className="size-4 text-[#E41F07]" />
              See how it works
            </Link>
          </div>
          <div style={{ animationDelay: "320ms" }} className="mt-8 grid w-full max-w-md animate-fade-up grid-cols-3 divide-x divide-[#E2E8F0] rounded-[5px] border border-[#E2E8F0] bg-[#F7F8F9]">
            {[
              { v: "10", l: "data sources" },
              { v: "20+", l: "chart types" },
              { v: "₹ L / Cr", l: "Indian format" },
            ].map((s) => (
              <div key={s.l} className="px-3 py-2.5">
                <p className={cn("text-base font-bold", heading)}>{s.v}</p>
                <p className="text-xs text-[#707070]">{s.l}</p>
              </div>
            ))}
          </div>
        </div>

        <div style={{ animationDelay: "200ms" }} className="animate-fade-up">
          <ProductPreview />
        </div>
      </div>
    </section>
  );
}

function Sources() {
  return (
    <section id="integrations" className="scroll-mt-16">
      <div className={cn(section, "py-16")}>
        <TCard>
          <TCardHeader
            title="Connect the data you already have"
          />
          <div className="grid grid-cols-2 gap-3 p-5 sm:grid-cols-3 lg:grid-cols-5">
            {integrations.map((i, n) => (
              <Reveal key={i.name} delay={(n % 5) * 50} className="flex items-center gap-3 rounded-[5px] border border-[#E2E8F0] bg-[#F7F8F9] p-2.5">
                <BrandLogo brand={i.brand} size="sm" />
                <div className="min-w-0">
                  <p className={cn("truncate text-sm font-medium", heading)}>{i.name}</p>
                  <p className="text-[11px] text-[#9D9D9D]">{i.kind}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </TCard>
      </div>
    </section>
  );
}

function Features() {
  const more = [
    { title: "Hindi, English, Hinglish", text: "Type or speak your question." },
    { title: "20+ charts and an India map", text: "Funnels, waterfalls, heatmaps, state-wise maps." },
    { title: "Join two reports", text: "Sales + Products by Product ID." },
    { title: "Compare any period", text: "vs last month, last year or any range." },
    { title: "Comments and roles", text: "@mentions, owner/admin/member/viewer." },
    { title: "Ask across all reports", text: "One question, every report at once." },
  ];
  return (
    <section id="features" className="scroll-mt-16 border-y border-[#E2E8F0] bg-white">
      <div className={cn(section, "py-20")}>
        <div className="flex max-w-2xl flex-col gap-3">
          <h2 className={cn("text-[28px] leading-tight font-bold tracking-tight sm:text-[32px]", heading)}>Everything you&apos;d ask an analyst for</h2>
          <p className={cn("text-[15px] leading-relaxed", body)}>Pick a feature to see it the way it looks in Darshak.</p>
        </div>
        <div className="mt-10">
          <FeatureTabs />
        </div>
        <div className="mt-14 border-t border-[#E2E8F0] pt-8">
          <p className={cn("text-sm font-semibold", heading)}>Also included</p>
          <dl className="mt-4 grid gap-x-10 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
            {more.map((m) => (
              <div key={m.title}>
                <dt className={cn("text-[15px] font-medium", heading)}>{m.title}</dt>
                <dd className="mt-0.5 text-sm text-[#707070]">{m.text}</dd>
              </div>
            ))}
          </dl>
        </div>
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
    <section id="how-it-works" className="scroll-mt-16">
      <div className={cn(section, "py-20")}>
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div className="max-w-xl">
            <h2 className={cn("text-[28px] leading-tight font-bold tracking-tight sm:text-[32px]", heading)}>From spreadsheet to decision in three steps</h2>
            <p className={cn("mt-3 text-[15px] leading-relaxed", body)}>No setup and no data team. If you can open Excel, you can use Darshak.</p>
          </div>
          <Link href="/login" className="inline-flex items-center gap-1.5 text-sm font-medium text-[#E41F07] hover:underline">
            Try it with your data
            <ArrowRightIcon className="size-4" />
          </Link>
        </div>
        <TCard className="mt-10 grid divide-y divide-[#E2E8F0] md:grid-cols-3 md:divide-x md:divide-y-0">
          {steps.map((s) => (
            <div key={s.n} className="flex flex-col p-6 sm:p-7">
              <span className="text-[44px] leading-none font-bold text-[#E2E8F0] tabular-nums">{s.n}</span>
              <h3 className={cn("mt-5 text-lg font-semibold", heading)}>{s.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#707070]">{s.text}</p>
              <p className="mt-6 flex items-center gap-2 border-t border-dashed border-[#E2E8F0] pt-4 text-[13px] text-[#1F2020]">
                <CheckIcon className="size-4 shrink-0 text-[#139411]" />
                {s.proof}
              </p>
            </div>
          ))}
        </TCard>
      </div>
    </section>
  );
}

function Pricing() {
  return (
    <section id="pricing" className="scroll-mt-16 border-y border-[#E2E8F0] bg-white">
      <div className={cn(section, "py-20")}>
        <SectionTitle title="Simple plans for every stage" text="Per workspace, billed monthly. Prices exclude GST. Start free — no card needed." />
        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {Object.values(PLANS).map((p, i) => {
            const pro = p.id === "pro";
            return (
              <Reveal key={p.id} delay={i * 80}>
                <TCard className={cn("flex h-full flex-col", pro && "border-[#1F2020] ring-1 ring-[#1F2020]")}>
                  <div className="border-b border-[#E2E8F0] px-6 py-5">
                    <div className="flex items-center justify-between">
                      <h3 className={cn("text-lg font-semibold", heading)}>{p.name}</h3>
                      {pro && <span className="rounded-[5px] bg-[#1F2020] px-2 py-0.5 text-[11px] font-medium text-white">Most popular</span>}
                    </div>
                    <p className="mt-1 text-sm text-[#707070]">{p.blurb}</p>
                    <p className={cn("mt-4 text-[34px] font-bold tracking-tight", heading)}>
                      {p.price}
                      <span className="text-sm font-normal text-[#707070]"> / month</span>
                    </p>
                  </div>
                  <ul className="flex flex-1 flex-col gap-2.5 px-6 py-5 text-sm text-[#1F2020]">
                    {p.features.map((f) => (
                      <li key={f} className="flex gap-2.5">
                        <CheckIcon className="mt-0.5 size-4 shrink-0 text-[#1F2020]" />
                        {f}
                      </li>
                    ))}
                  </ul>
                  <div className="px-6 pb-6">
                    <Link
                      href="/login"
                      className={cn(
                        "inline-flex h-10 w-full items-center justify-center rounded-[5px] text-sm font-medium transition-colors",
                        pro ? "bg-[#E41F07] text-white hover:bg-[#c11a06]" : "border border-[#E8E8E8] bg-[#F7F8F9] text-[#1F2020] hover:bg-[#EEF2F6]",
                      )}
                    >
                      {p.id === "free" ? "Start free" : `Choose ${p.name}`}
                    </Link>
                  </div>
                </TCard>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function Security() {
  const items: { icon: React.ComponentType; title: string; text: string }[] = [
    { icon: ShieldCheckIcon, title: "Workspace isolation", text: "Row-level security keeps every workspace's data separate." },
    { icon: LockIcon, title: "Encrypted keys", text: "Database passwords and app keys are encrypted, never shown again." },
    { icon: EyeIcon, title: "Read-only connections", text: "Darshak only reads from your apps and databases." },
    { icon: KeyRoundIcon, title: "Roles that fit", text: "Owner, admin, member and view-only access." },
    { icon: LanguagesIcon, title: "Made for India", text: "₹, lakh & crore, Indian financial year, Hindi answers." },
    { icon: DatabaseIcon, title: "Your data stays yours", text: "Delete any report anytime. Never used to train AI." },
  ];
  return (
    <section id="security" className="scroll-mt-16">
      <div className={cn(section, "py-20")}>
        <SectionTitle title="Built to be trusted with real business data" text="Security from day one, so you can bring your actual numbers with confidence." />
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((s, i) => (
            <Reveal key={s.title} delay={(i % 3) * 80}>
              <TCard className="flex h-full items-start gap-3 p-5">
                <IconBox>
                  <s.icon />
                </IconBox>
                <div>
                  <h3 className={cn("text-[15px] font-semibold", heading)}>{s.title}</h3>
                  <p className="mt-1 text-sm text-[#707070]">{s.text}</p>
                </div>
              </TCard>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function Faq() {
  return (
    <section id="faq" className="scroll-mt-16 border-t border-[#E2E8F0] bg-white">
      <div className={cn(section, "grid gap-10 py-20 lg:grid-cols-[1fr_1.5fr]")}>
        <SectionTitle center={false} title="Questions, answered" text="Can't find what you're looking for? Write to us and we'll reply within a day." />
        <TCard className="px-5">
          <Accordion className="w-full">
            {faqs.map((f) => (
              <AccordionItem key={f.q} value={f.q}>
                <AccordionTrigger className="py-4 text-left text-[15px] font-medium text-[#1F2020]">{f.q}</AccordionTrigger>
                <AccordionContent className="text-sm leading-relaxed text-[#707070]">{f.a}</AccordionContent>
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
    <section className="border-t border-[#E2E8F0]">
      <div className={cn(section, "py-16")}>
        <Reveal>
          <div className="flex flex-col items-start justify-between gap-6 rounded-[5px] border border-[#E2E8F0] bg-white px-6 py-8 shadow-[0px_4px_4px_0px_rgba(219,219,219,0.25)] sm:px-10 md:flex-row md:items-center">
            <div>
              <h2 className={cn("text-2xl font-bold tracking-tight sm:text-[28px]", heading)}>Start understanding your business today</h2>
              <p className="mt-1.5 text-sm text-[#707070]">Free workspace in under a minute. No credit card, no setup, no data team.</p>
            </div>
            <Link href="/login" className={cn(buttonVariants({ size: "lg" }), "h-11 shrink-0 rounded-[5px] px-6")}>
              Get started free
              <ArrowRightIcon />
            </Link>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

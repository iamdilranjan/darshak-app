import Link from "next/link";
import {
  ArrowRightIcon,
  BarChart3Icon,
  BrainCircuitIcon,
  DatabaseZapIcon,
  FileSpreadsheetIcon,
  FileTextIcon,
  KeyRoundIcon,
  LayoutDashboardIcon,
  LockIcon,
  MessagesSquareIcon,
  ShieldCheckIcon,
  Trash2Icon,
  UploadCloudIcon,
  UsersIcon,
  WandSparklesIcon,
} from "lucide-react";

import { ProductPreview } from "@/components/marketing/product-preview";
import { SiteFooter } from "@/components/marketing/site-footer";
import { SiteHeader } from "@/components/marketing/site-header";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const steps = [
  {
    icon: UploadCloudIcon,
    title: "Upload your data",
    description: "Drop in a CSV, Excel or JSON file. Darshak detects columns, types and quality issues automatically.",
  },
  {
    icon: BrainCircuitIcon,
    title: "Get instant analysis",
    description: "Trends, outliers, correlations and key metrics are surfaced in seconds — with plain-language summaries.",
  },
  {
    icon: MessagesSquareIcon,
    title: "Ask and share",
    description: "Ask questions in plain English, pin answers to dashboards and share reports with your team.",
  },
];

const features = [
  {
    icon: FileSpreadsheetIcon,
    title: "Works with your files",
    description: "CSV, Excel and JSON with automatic schema detection, cleaning and preview.",
    className: "md:col-span-2",
  },
  {
    icon: WandSparklesIcon,
    title: "AI insights",
    description: "Trends, anomalies and recommendations, explained like an analyst would.",
  },
  {
    icon: LayoutDashboardIcon,
    title: "Your dashboards, your way",
    description: "Drag-and-drop layouts, custom charts and colors. Build the view your team actually needs.",
  },
  {
    icon: BarChart3Icon,
    title: "Custom metrics",
    description: "Define formulas like Profit or Margin % once and reuse them everywhere — no code.",
  },
  {
    icon: UsersIcon,
    title: "Built for teams",
    description: "Workspaces, roles and invites so the whole team works from the same numbers.",
  },
  {
    icon: FileTextIcon,
    title: "Reports in one click",
    description: "Export polished PDF reports and share read-only links with stakeholders.",
    className: "md:col-span-2",
  },
];

const security = [
  {
    icon: ShieldCheckIcon,
    title: "Workspace isolation",
    description: "Row-level security at the database layer keeps every workspace's data separate.",
  },
  {
    icon: LockIcon,
    title: "Encrypted everywhere",
    description: "Data is encrypted in transit and at rest on trusted cloud infrastructure.",
  },
  {
    icon: KeyRoundIcon,
    title: "Role-based access",
    description: "Owners, admins and members — control exactly who can see and change what.",
  },
  {
    icon: Trash2Icon,
    title: "You stay in control",
    description: "Your data is yours. Delete any dataset or your whole workspace at any time.",
  },
];

const faqs = [
  {
    q: "Do I need to know SQL or coding?",
    a: "No. Upload a file and ask questions in plain English. Darshak writes the queries for you and shows them if you want to check the logic.",
  },
  {
    q: "Which file types are supported?",
    a: "CSV, Excel (.xlsx, .xls) and JSON today. Direct connections to databases and Google Sheets are on the roadmap.",
  },
  {
    q: "Is my data safe?",
    a: "Each workspace is isolated at the database level, data is encrypted in transit and at rest, and only members you invite can access it. The AI only sees the parts of your data needed to answer a question.",
  },
  {
    q: "Can I use Darshak with my team?",
    a: "Yes. Create a workspace, invite teammates and assign roles. Everyone works from the same datasets and dashboards.",
  },
  {
    q: "How much does it cost?",
    a: "Darshak is free while in early access. Paid plans with higher limits and team features will be announced before launch.",
  },
];

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div className="bg-grid pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_70%)]" />
          <div className="pointer-events-none absolute -top-40 left-1/2 h-[480px] w-[900px] -translate-x-1/2 rounded-full bg-primary/15 blur-3xl" />

          <div className="relative mx-auto flex w-full max-w-6xl flex-col items-center px-4 pt-20 pb-16 text-center sm:px-6 sm:pt-28">
            <Badge variant="outline" className="gap-2 rounded-full bg-background/60 px-3 py-1 text-xs backdrop-blur">
              <span className="size-1.5 rounded-full bg-emerald-500" />
              Now in early access
            </Badge>
            <h1 className="mt-6 max-w-4xl text-4xl font-semibold tracking-tight text-balance sm:text-6xl">
              Your AI business analyst,{" "}
              <span className="bg-gradient-to-r from-primary to-chart-5 bg-clip-text text-transparent">
                ready in seconds
              </span>
            </h1>
            <p className="mt-6 max-w-2xl text-lg text-pretty text-muted-foreground">
              Upload a spreadsheet and get insights, charts and answers instantly. Build dashboards your way and ask
              questions in plain English — no SQL, no code.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link href="/login" className={cn(buttonVariants({ size: "lg" }), "h-11 px-6")}>
                Start for free
                <ArrowRightIcon />
              </Link>
              <Link href="#how-it-works" className={cn(buttonVariants({ size: "lg", variant: "outline" }), "h-11 px-6")}>
                See how it works
              </Link>
            </div>
            <p className="mt-4 text-xs text-muted-foreground">Free during early access · No credit card required</p>

            <div className="mt-16 w-full max-w-5xl text-left">
              <ProductPreview />
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="how-it-works" className="scroll-mt-20 border-t border-border/60 bg-muted/30">
          <div className="mx-auto w-full max-w-6xl px-4 py-24 sm:px-6">
            <SectionHeading
              eyebrow="How it works"
              title="From raw data to decisions in three steps"
              description="No setup, no data team required. If you can open a spreadsheet, you can use Darshak."
            />
            <div className="mt-14 grid gap-6 md:grid-cols-3">
              {steps.map((step, i) => (
                <div key={step.title} className="relative rounded-xl border border-border/60 bg-card p-6">
                  <div className="flex items-center justify-between">
                    <IconTile icon={step.icon} />
                    <span className="font-mono text-sm text-muted-foreground/60">0{i + 1}</span>
                  </div>
                  <h3 className="mt-5 font-semibold">{step.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{step.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Features */}
        <section id="features" className="scroll-mt-20">
          <div className="mx-auto w-full max-w-6xl px-4 py-24 sm:px-6">
            <SectionHeading
              eyebrow="Features"
              title="Everything you need to understand your business"
              description="Powerful analysis under the hood, a simple experience on top — customizable to how your team works."
            />
            <div className="mt-14 grid gap-4 md:grid-cols-3">
              {features.map((feature) => (
                <div
                  key={feature.title}
                  className={cn(
                    "group rounded-xl border border-border/60 bg-card p-6 transition-colors hover:border-primary/30",
                    feature.className,
                  )}
                >
                  <IconTile icon={feature.icon} />
                  <h3 className="mt-5 font-semibold">{feature.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{feature.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Chat showcase */}
        <section className="border-t border-border/60 bg-muted/30">
          <div className="mx-auto grid w-full max-w-6xl items-center gap-12 px-4 py-24 sm:px-6 lg:grid-cols-2">
            <div>
              <SectionHeading
                align="left"
                eyebrow="Chat with your data"
                title="Ask a question. Get an answer you can trust."
                description="Darshak turns your question into a precise query, runs it on your data and answers with numbers and a chart — showing its work so you can verify every result."
              />
              <ul className="mt-8 flex flex-col gap-3 text-sm">
                {[
                  "Answers grounded in your actual data, not guesses",
                  "See the exact query behind every answer",
                  "Pin any answer to a dashboard in one click",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-3">
                    <span className="mt-1 flex size-4 shrink-0 items-center justify-center rounded-full bg-primary/15">
                      <span className="size-1.5 rounded-full bg-primary" />
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-col gap-4 rounded-2xl border border-border/60 bg-card p-5 shadow-xl shadow-primary/5">
              <div className="ml-auto max-w-xs rounded-xl rounded-tr-sm bg-primary px-4 py-2.5 text-sm text-primary-foreground">
                Compare Q1 vs Q2 revenue by category
              </div>
              <div className="flex flex-col gap-4 rounded-xl rounded-tl-sm border border-border/60 bg-background p-4">
                <p className="text-sm leading-relaxed">
                  Q2 revenue was up <span className="font-semibold">14%</span> overall. Electronics led the growth,
                  while Home &amp; Kitchen dipped slightly.
                </p>
                <div className="flex flex-col gap-2.5">
                  {[
                    { c: "Electronics", q1: 62, q2: 84 },
                    { c: "Fashion", q1: 48, q2: 55 },
                    { c: "Home & Kitchen", q1: 40, q2: 37 },
                  ].map((row) => (
                    <div key={row.c} className="grid grid-cols-[110px_1fr] items-center gap-3 text-xs">
                      <span className="text-muted-foreground">{row.c}</span>
                      <div className="flex flex-col gap-1">
                        <div className="h-2 rounded-full bg-primary/25" style={{ width: `${row.q1}%` }} />
                        <div className="h-2 rounded-full bg-primary" style={{ width: `${row.q2}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
                <div className="flex gap-4 text-[11px] text-muted-foreground">
                  <span className="flex items-center gap-1.5">
                    <span className="size-2 rounded-full bg-primary/25" /> Q1
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="size-2 rounded-full bg-primary" /> Q2
                  </span>
                  <span className="ml-auto flex items-center gap-1.5">
                    <DatabaseZapIcon className="size-3" /> Query on 12,480 rows
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Security */}
        <section id="security" className="scroll-mt-20">
          <div className="mx-auto w-full max-w-6xl px-4 py-24 sm:px-6">
            <SectionHeading
              eyebrow="Security"
              title="Your data stays yours"
              description="Built on a secure foundation from day one, so you can bring real business data with confidence."
            />
            <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {security.map((item) => (
                <div key={item.title} className="rounded-xl border border-border/60 bg-card p-6">
                  <IconTile icon={item.icon} />
                  <h3 className="mt-5 font-semibold">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{item.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="scroll-mt-20 border-t border-border/60 bg-muted/30">
          <div className="mx-auto grid w-full max-w-6xl gap-12 px-4 py-24 sm:px-6 lg:grid-cols-[1fr_1.4fr]">
            <SectionHeading
              align="left"
              eyebrow="FAQ"
              title="Questions, answered"
              description="Can't find what you're looking for? Reach out and we'll get back to you."
            />
            <Accordion className="w-full">
              {faqs.map((faq) => (
                <AccordionItem key={faq.q} value={faq.q}>
                  <AccordionTrigger className="text-left text-base">{faq.q}</AccordionTrigger>
                  <AccordionContent className="leading-relaxed text-muted-foreground">{faq.a}</AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        </section>

        {/* CTA */}
        <section>
          <div className="mx-auto w-full max-w-6xl px-4 py-24 sm:px-6">
            <div className="relative overflow-hidden rounded-3xl bg-primary px-6 py-16 text-center text-primary-foreground sm:px-16">
              <div className="pointer-events-none absolute -top-24 -right-24 size-72 rounded-full bg-white/10 blur-2xl" />
              <div className="pointer-events-none absolute -bottom-24 -left-24 size-72 rounded-full bg-chart-5/30 blur-2xl" />
              <h2 className="relative text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
                Start understanding your data today
              </h2>
              <p className="relative mx-auto mt-4 max-w-xl text-primary-foreground/80">
                Create your free workspace in seconds. No credit card, no setup.
              </p>
              <Link
                href="/login"
                className={cn(
                  buttonVariants({ size: "lg", variant: "secondary" }),
                  "relative mt-8 h-11 px-6",
                )}
              >
                Get started free
                <ArrowRightIcon />
              </Link>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}

function SectionHeading({
  eyebrow,
  title,
  description,
  align = "center",
}: {
  eyebrow: string;
  title: string;
  description: string;
  align?: "center" | "left";
}) {
  return (
    <div className={cn("flex max-w-2xl flex-col gap-3", align === "center" && "mx-auto items-center text-center")}>
      <p className="text-sm font-medium text-primary">{eyebrow}</p>
      <h2 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">{title}</h2>
      <p className="text-pretty text-muted-foreground">{description}</p>
    </div>
  );
}

function IconTile({ icon: Icon }: { icon: React.ComponentType<{ className?: string }> }) {
  return (
    <span className="flex size-10 items-center justify-center rounded-lg border border-primary/15 bg-primary/10 text-primary">
      <Icon className="size-5" />
    </span>
  );
}

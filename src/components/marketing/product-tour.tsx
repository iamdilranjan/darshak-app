import Image, { type StaticImageData } from "next/image";
import { CheckIcon } from "lucide-react";

import { Reveal } from "@/components/motion/reveal";
import { cn } from "@/lib/utils";

import chartsShot from "@/assets/landing/charts.webp";
import insightsShot from "@/assets/landing/insights.webp";
import kpisShot from "@/assets/landing/kpis.webp";

// Each feature shown with a real screenshot from the app (sample data).
// `wide` screenshots sit under their text at full width instead of beside it.
const rows: { title: string; text: string; points: string[]; image: StaticImageData; alt: string; wide?: boolean }[] = [
  {
    title: "A report the moment your data arrives",
    text: "No templates to set up. Darshak reads your columns and builds the KPIs, the trend and a forecast for you.",
    points: ["Change vs last month or last year", "Lakhs and crores, the way you read numbers", "Refreshes on its own for connected sources"],
    image: kpisShot,
    alt: "KPI cards with month-on-month change and a revenue chart with forecast",
  },
  {
    title: "The reason behind every number",
    text: "Each report opens with a short summary of what moved and why, written in plain language.",
    points: ["Trends, top performers and outliers", "Ask follow-up questions in English, Hindi or Hinglish", "Every answer shows the numbers behind it"],
    image: insightsShot,
    alt: "Report summary with forecast, trend and top performer insights",
    wide: true,
  },
  {
    title: "Charts for every question",
    text: "Break revenue down by region, product or customer. Filter, compare periods and save the views you use often.",
    points: ["20+ chart types and an India map", "Excel and CSV export from any chart", "Read-only share links for clients"],
    image: chartsShot,
    alt: "Revenue by region bar chart and revenue by category donut chart",
  },
];

export function ProductTour() {
  return (
    <div className="mt-14 flex flex-col gap-20">
      {rows.map((r, i) => (
        <Reveal key={r.title} className={cn("grid items-center gap-8", !r.wide && "lg:grid-cols-[0.8fr_1.2fr] lg:gap-14")}>
          <div className={cn(r.wide ? "grid gap-x-14 gap-y-5 lg:grid-cols-[0.8fr_1.2fr] lg:items-end" : i % 2 === 1 && "lg:order-2")}>
            <div>
              <h3 className="text-[28px] leading-snug font-semibold tracking-tight text-[#0F172A]">{r.title}</h3>
              <p className="mt-3 text-[17px] leading-relaxed text-[#475569]">{r.text}</p>
            </div>
            <ul className={cn("flex flex-col gap-2.5 text-sm text-[#334155]", !r.wide && "mt-5")}>
              {r.points.map((p) => (
                <li key={p} className="flex items-start gap-2">
                  <CheckIcon className="mt-0.5 size-4 shrink-0 text-[#3538CD]" />
                  {p}
                </li>
              ))}
            </ul>
          </div>
          <div className="overflow-hidden rounded-[10px] border border-[#E2E8F0] bg-white shadow-[0_8px_30px_-12px_rgba(15,23,42,0.18)]">
            <Image src={r.image} alt={r.alt} sizes={r.wide ? "(min-width: 1152px) 1104px, 100vw" : "(min-width: 1024px) 640px, 100vw"} className="h-auto w-full" />
          </div>
        </Reveal>
      ))}
    </div>
  );
}

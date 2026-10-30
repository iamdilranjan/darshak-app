import {
  AlertTriangleIcon,
  ChartSplineIcon,
  CrownIcon,
  InfoIcon,
  LinkIcon,
  TrendingDownIcon,
  TrendingUpIcon,
} from "lucide-react";

import { IconTile, type IconTone } from "@/components/icon-tile";
import type { Insight } from "@/lib/datasets/analyze";

// Tone is never shown by color alone: each insight has its own icon and a text label.
function look(insight: Insight): { icon: typeof InfoIcon; tone: IconTone; label: string } {
  switch (insight.kind) {
    case "trend":
      return insight.tone === "negative"
        ? { icon: TrendingDownIcon, tone: "danger", label: "Trend" }
        : { icon: TrendingUpIcon, tone: "success", label: "Trend" };
    case "forecast":
      return { icon: ChartSplineIcon, tone: "neutral", label: "Forecast" };
    case "top":
      return { icon: CrownIcon, tone: "neutral", label: "Top performer" };
    case "correlation":
      return { icon: LinkIcon, tone: "neutral", label: "Relationship" };
    case "outlier":
      return { icon: AlertTriangleIcon, tone: "warning", label: "Outliers" };
    case "missing":
      return { icon: AlertTriangleIcon, tone: "warning", label: "Data quality" };
    default:
      return { icon: InfoIcon, tone: "neutral", label: "Overview" };
  }
}

export function InsightCard({ insight, index }: { insight: Insight; index: number }) {
  const { icon, tone, label } = look(insight);
  return (
    <div
      style={{ animationDelay: `${index * 70}ms` }}
      className="flex animate-fade-up gap-3 rounded-md border border-border bg-card p-4 shadow-card"
    >
      <IconTile icon={icon} tone={tone} size="sm" />
      <div className="min-w-0">
        <p className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">{label}</p>
        <p className="mt-0.5 text-sm font-semibold text-foreground">{insight.title}</p>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{insight.detail}</p>
      </div>
    </div>
  );
}

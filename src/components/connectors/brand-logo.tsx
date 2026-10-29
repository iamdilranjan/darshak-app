import { FileSpreadsheetIcon, MergeIcon } from "lucide-react";
import { siGoogleanalytics, siGooglesheets, siMysql, siPostgresql, siRazorpay, siShopify, siWoocommerce, siZoho, type SimpleIcon } from "simple-icons";

import { cn } from "@/lib/utils";

// Brand marks from Simple Icons (CC0), used only to show which service a connection is for.
const ICONS: Record<string, SimpleIcon> = {
  gsheet: siGooglesheets,
  postgres: siPostgresql,
  mysql: siMysql,
  shopify: siShopify,
  woocommerce: siWoocommerce,
  razorpay: siRazorpay,
  zoho_books: siZoho,
  google_analytics: siGoogleanalytics,
};

export type Brand = keyof typeof ICONS | "tally" | "join" | "upload" | "database";

const SIZES = { sm: "size-8 [&_svg]:size-5", md: "size-10 [&_svg]:size-6", lg: "size-12 [&_svg]:size-7" };

export function BrandLogo({ brand, size = "md", className }: { brand: string; size?: keyof typeof SIZES; className?: string }) {
  const icon = ICONS[brand === "database" ? "postgres" : brand];
  const box = cn("flex shrink-0 items-center justify-center rounded-md border border-border bg-white dark:bg-white/95", SIZES[size], className);

  if (icon) {
    return (
      <span className={box} title={icon.title}>
        <svg role="img" viewBox="0 0 24 24" fill={`#${icon.hex}`} aria-label={icon.title}>
          <path d={icon.path} />
        </svg>
      </span>
    );
  }
  // No published mark for Tally in Simple Icons, so a plain letter in its blue.
  if (brand === "tally") {
    return (
      <span className={cn(box, "font-bold text-[#1B4F9C]", size === "sm" ? "text-sm" : "text-base")} aria-label="Tally">
        T
      </span>
    );
  }
  const Icon = brand === "join" ? MergeIcon : FileSpreadsheetIcon;
  return (
    <span className={cn(box, brand === "join" ? "text-[#3538CD]" : "text-[#0E9384]")}>
      <Icon />
    </span>
  );
}

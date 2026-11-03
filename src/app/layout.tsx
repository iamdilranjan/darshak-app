import type { Metadata } from "next";
import { Geist_Mono, Golos_Text } from "next/font/google";
import "./globals.css";

const golos = Golos_Text({
  variable: "--font-golos",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const siteUrl = (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/$/, "");
const description =
  "Connect Excel, Tally, Shopify or your database. Darshak builds the report, explains every change in plain language, and emails your team a summary every morning.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "Darshak — AI Business Analyst", template: "%s" },
  description,
  applicationName: "Darshak",
  keywords: ["AI business analyst", "Tally reports", "Shopify analytics", "Excel dashboard", "sales report India", "business intelligence"],
  openGraph: {
    type: "website",
    siteName: "Darshak",
    title: "Darshak — Know what changed in your business, and why",
    description,
    url: "/",
    locale: "en_IN",
  },
  twitter: { card: "summary_large_image", title: "Darshak — AI Business Analyst", description },
  alternates: { canonical: "/" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${golos.variable} ${geistMono.variable} h-full text-[14px] antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}

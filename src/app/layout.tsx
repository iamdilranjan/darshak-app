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

export const metadata: Metadata = {
  title: "Darshak — AI Business Analyst",
  description: "Upload your data, get instant insights and chat with it using AI.",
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

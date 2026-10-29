import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const features = [
  {
    title: "Upload any data",
    description: "CSV, Excel aur JSON files upload karo. Schema apne aap detect hoga.",
  },
  {
    title: "Instant insights",
    description: "Trends, outliers aur correlations seconds mein, bina code ke.",
  },
  {
    title: "Chat with your data",
    description: "Sawaal poochho, AI query chalake chart ke saath jawab dega.",
  },
  {
    title: "Your dashboards",
    description: "Charts, metrics aur layout apne hisaab se customize karo.",
  },
];

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-16 px-4 py-24">
      <section className="flex flex-col items-start gap-6">
        <span className="rounded-full border px-3 py-1 text-sm text-muted-foreground">
          दर्शक · AI Business Analyst
        </span>
        <h1 className="max-w-2xl text-4xl font-semibold tracking-tight sm:text-5xl">
          Upload your data. Get instant insights. Chat with AI.
        </h1>
        <p className="max-w-xl text-lg text-muted-foreground">
          Darshak raw data ko clear insights aur dashboards mein badalta hai, bina ek line code
          likhe.
        </p>
        <div className="flex gap-3">
          <Link href="/login" className={buttonVariants({ size: "lg" })}>
            Get started
          </Link>
          <Link href="#features" className={buttonVariants({ size: "lg", variant: "outline" })}>
            Features
          </Link>
        </div>
      </section>

      <section id="features" className="grid gap-4 sm:grid-cols-2">
        {features.map((feature) => (
          <Card key={feature.title}>
            <CardHeader>
              <CardTitle>{feature.title}</CardTitle>
              <CardDescription>{feature.description}</CardDescription>
            </CardHeader>
          </Card>
        ))}
      </section>
    </main>
  );
}

// Plans and their limits. Keep the numbers in sync with public.plan_limit() in
// supabase/migrations/20261029090000_workspace_admin.sql — the database enforces them.

export type PlanId = "free" | "pro" | "business";

export type Plan = {
  id: PlanId;
  name: string;
  price: string;
  blurb: string;
  limits: { reports: number; members: number; aiDaily: number };
  features: string[];
};

export const PLANS: Record<PlanId, Plan> = {
  free: {
    id: "free",
    name: "Free",
    price: "₹0",
    blurb: "Try Darshak on your own data.",
    limits: { reports: 5, members: 2, aiDaily: 30 },
    features: ["5 reports", "2 people", "30 AI answers a day", "Files, Google Sheets and databases", "Share links and PDF export"],
  },
  pro: {
    id: "pro",
    name: "Pro",
    price: "₹999",
    blurb: "For a small team that reports every week.",
    limits: { reports: 50, members: 10, aiDaily: 300 },
    features: ["50 reports", "10 people", "300 AI answers a day", "Everything in Free", "Priority email support"],
  },
  business: {
    id: "business",
    name: "Business",
    price: "₹2,999",
    blurb: "For companies running on their data.",
    limits: { reports: 500, members: 50, aiDaily: 2000 },
    features: ["500 reports", "50 people", "2,000 AI answers a day", "Everything in Pro", "Onboarding help"],
  },
};

export function planOf(id: string | null | undefined): Plan {
  return PLANS[(id as PlanId) in PLANS ? (id as PlanId) : "free"];
}

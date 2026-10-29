import Link from "next/link";

import { CONTACT_EMAIL, LegalPage } from "@/components/marketing/legal-page";

export const metadata = { title: "Terms of Service — Darshak" };

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of Service"
      updated="29 October 2026"
      intro="These terms are the agreement between you (and the organisation you act for) and Darshak when you use the service. By creating an account you accept them."
      sections={[
        {
          heading: "The service",
          body: <p>Darshak turns your files, Google Sheets and databases into reports with KPIs, charts, forecasts and an AI analyst. Features and limits depend on your plan.</p>,
        },
        {
          heading: "Your account and workspace",
          body: (
            <ul>
              <li>Keep your sign-in email secure; you are responsible for activity in your account.</li>
              <li>The workspace owner controls who is invited and what plan the workspace is on.</li>
              <li>You must be 18 or older, or have permission from a guardian.</li>
            </ul>
          ),
        },
        {
          heading: "Your data",
          body: (
            <p>
              You own the data you add. You give us permission to store and process it only to provide the service. You confirm you have the
              right to upload it, and that database connections you add use credentials you are allowed to use (preferably read-only).
              See the <Link href="/privacy" className="font-medium text-primary hover:underline">Privacy Policy</Link>.
            </p>
          ),
        },
        {
          heading: "AI answers and forecasts",
          body: (
            <p>
              AI answers and forecasts are generated automatically and can be wrong. Each chart shows the query behind it so you can check it.
              Do not rely on them alone for financial, legal or safety decisions.
            </p>
          ),
        },
        {
          heading: "Acceptable use",
          body: (
            <ul>
              <li>No illegal content, malware, or data you have no right to process.</li>
              <li>No attempts to break security, access other workspaces, or overload the service.</li>
              <li>No reselling the service without our written agreement.</li>
            </ul>
          ),
        },
        {
          heading: "Plans and payment",
          body: (
            <p>
              Paid plans are billed monthly per workspace, plus GST. You can cancel any time; the plan stays active until the end of the paid
              period. Fees already paid are not refunded except where the law requires.
            </p>
          ),
        },
        {
          heading: "Availability and liability",
          body: (
            <p>
              We work to keep Darshak available and your data safe, but the service is provided &ldquo;as is&rdquo;. To the extent the law
              allows, our total liability is limited to the fees you paid in the 3 months before the claim.
            </p>
          ),
        },
        {
          heading: "Ending the agreement",
          body: <p>You can delete your reports and stop using Darshak at any time. We may suspend accounts that break these terms, after notice where possible.</p>,
        },
        {
          heading: "Law and contact",
          body: (
            <p>
              These terms are governed by the laws of India. Questions: <strong>{CONTACT_EMAIL}</strong>.
            </p>
          ),
        },
      ]}
    />
  );
}

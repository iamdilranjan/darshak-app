import { CONTACT_EMAIL, LegalPage } from "@/components/marketing/legal-page";

export const metadata = { title: "Privacy Policy — Darshak" };

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      updated="29 October 2026"
      intro="Darshak is an AI business analyst. This policy explains what personal data we collect, why, and the choices you have. It is written to meet India's Digital Personal Data Protection Act, 2023 (DPDP Act)."
      sections={[
        {
          heading: "Who we are",
          body: (
            <p>
              Darshak (&ldquo;we&rdquo;, &ldquo;us&rdquo;) is the data fiduciary for account data. For the business data you upload, your
              organisation is in control and we process it only on your instructions. Contact: <strong>{CONTACT_EMAIL}</strong>.
            </p>
          ),
        },
        {
          heading: "What we collect",
          body: (
            <ul>
              <li><strong>Account data:</strong> your email, name and profile picture (if you sign in with Google).</li>
              <li><strong>Workspace data:</strong> files, Google Sheet links, database connection details and the reports, charts and chats you create.</li>
              <li><strong>Usage data:</strong> counts such as reports created and AI answers, used for plan limits.</li>
            </ul>
          ),
        },
        {
          heading: "How we use it",
          body: (
            <ul>
              <li>To sign you in and run your workspace.</li>
              <li>To analyse your data and answer your questions. Questions and the summary statistics needed to answer them are sent to our AI provider (Groq). Raw files are not sent.</li>
              <li>To enforce plan limits, keep the service secure and contact you about your account.</li>
            </ul>
          ),
        },
        {
          heading: "Where it is stored and who can see it",
          body: (
            <>
              <p>
                Data is stored with Supabase (database and file storage). Every workspace is isolated with row-level security, so only its
                members can read it. Database passwords and workspace AI keys are encrypted with AES-256.
              </p>
              <p>Shared report links show only the computed KPIs and charts you chose to share, never the raw data file.</p>
              <p>We do not sell your data or use your business data to train AI models.</p>
            </>
          ),
        },
        {
          heading: "How long we keep it",
          body: <p>Until you delete it or ask us to close your account. When you delete a report, its data file and charts are removed from Darshak.</p>,
        },
        {
          heading: "Your rights",
          body: (
            <p>
              Under the DPDP Act you can ask to access, correct or erase your personal data, withdraw consent, and nominate someone to act for
              you. Write to <strong>{CONTACT_EMAIL}</strong>; we reply within 30 days. If you are not satisfied, you may complain to the Data
              Protection Board of India.
            </p>
          ),
        },
        {
          heading: "Changes",
          body: <p>If we change this policy in a way that matters, we will tell workspace owners by email before it takes effect.</p>,
        },
      ]}
    />
  );
}

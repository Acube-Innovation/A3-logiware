import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Logo } from "@/components/Logo";
import { site } from "@/lib/content";

type Section = { heading: string; body: string[] };
type LegalPage = { title: string; updated: string; intro: string; sections: Section[] };

const PAGES: Record<string, LegalPage> = {
  "privacy": {
    title: "Privacy Policy",
    updated: "5 August 2026",
    intro:
      "This policy explains what information the a3-logistics.ai website (for A3 Logiware, a product of Acube Innovation Pvt Ltd) handles, why, and how.",
    sections: [
      {
        heading: "What this website collects",
        body: [
          "This is a fully static informational website. It has no user accounts, no login, and no database — nothing you type here is stored on our servers by this site.",
          "The contact and demo forms prepare a message in your own email or WhatsApp app. The information you choose to send (name, phone, company, message, preferred demo slot) reaches us only when you send that message yourself.",
          "We do not use tracking cookies or sell personal information.",
        ],
      },
      {
        heading: "How we use what you send us",
        body: [
          "Details you email or WhatsApp to us are used to respond to your enquiry, schedule product demonstrations and follow up on your interest in A3 Logiware.",
          "We do not send marketing communications without your consent.",
        ],
      },
      {
        heading: "Retention & your rights",
        body: [
          "Enquiry records are retained only as long as needed for business purposes.",
          "You may request access to, correction of, or deletion of your personal data by writing to " + site.email + ".",
          "This policy is aligned with India's Digital Personal Data Protection (DPDP) Act. For any privacy question, contact " + site.email + ".",
        ],
      },
    ],
  },
  "terms": {
    title: "Terms of Service",
    updated: "5 August 2026",
    intro:
      "These terms govern the use of the a3-logistics.ai website and the A3 Logiware implementation services offered by Acube Innovation Pvt Ltd.",
    sections: [
      {
        heading: "The service",
        body: [
          "A3 Logiware is a logistics management platform built on ERPNext, delivered as an implementation project with optional ongoing engagement models. Website content is for information; features and packages may evolve over time.",
          "Implementation scope, timelines and deliverables are defined in a written proposal or agreement before any engagement begins.",
        ],
      },
      {
        heading: "Pricing & payment",
        body: [
          "Package prices listed on this website are one-time implementation fees in USD, exclusive of applicable taxes, and are indicative — the final quotation depends on the agreed scope.",
          "Monthly engagement models are billed in advance and may be adjusted or ended per the terms of the signed agreement.",
        ],
      },
      {
        heading: "Acceptable use",
        body: [
          "You agree to provide accurate information when contacting us and not to misuse this website (including automated abuse of forms).",
        ],
      },
      {
        heading: "Liability & contact",
        body: [
          'The website is provided on an "as is" basis to the maximum extent permitted by law. Service warranties, if any, are those stated in a signed agreement.',
          "Questions about these terms: " + site.email + ".",
        ],
      },
    ],
  },
};

export function generateStaticParams() {
  return Object.keys(PAGES).map((slug) => ({ slug }));
}

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const page = PAGES[params.slug];
  return { title: page ? `${page.title} — a3-logistics.ai` : "Legal — a3-logistics.ai" };
}

export default function LegalPageView({ params }: { params: { slug: string } }) {
  const page = PAGES[params.slug];
  if (!page) notFound();

  return (
    <div className="min-h-screen bg-canvas">
      <header className="border-b border-ink/5 bg-white">
        <div className="container-px mx-auto flex h-16 max-w-4xl items-center justify-between">
          <Logo />
          <Link href="/" className="text-sm font-semibold text-muted hover:text-orange-dark">← Back to home</Link>
        </div>
      </header>

      <main className="container-px mx-auto max-w-3xl py-12">
        <span className="eyebrow">Legal</span>
        <h1 className="mt-2 text-3xl font-extrabold text-ink">{page.title}</h1>
        <p className="mt-1 text-xs text-muted">Last updated: {page.updated}</p>
        <p className="mt-5 text-ink-soft">{page.intro}</p>

        <div className="mt-8 space-y-8">
          {page.sections.map((s) => (
            <section key={s.heading}>
              <h2 className="text-lg font-bold text-ink">{s.heading}</h2>
              <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-ink-soft">
                {s.body.map((b, i) => (
                  <li key={i}>{b}</li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        <div className="mt-10 flex flex-wrap gap-4 border-t border-ink/10 pt-6 text-sm">
          {Object.entries(PAGES).map(([slug, p]) => (
            <Link key={slug} href={`/legal/${slug}`} className={`font-semibold ${slug === params.slug ? "text-ink" : "text-sky-dark hover:underline"}`}>
              {p.title}
            </Link>
          ))}
        </div>
      </main>
    </div>
  );
}

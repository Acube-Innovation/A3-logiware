"use client";

import { useState, type FormEvent } from "react";
import { site } from "@/lib/content";
import { Icons } from "./icons";
import { ScheduleDemoButton } from "./DemoScheduler";

/** Static site: submitting opens the visitor's own email client with a
 *  pre-filled message to our sales inbox; WhatsApp is the co-equal path. */
export function Contact() {
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const name = String(fd.get("name") || "").trim();
    const email = String(fd.get("email") || "").trim();
    const phone = String(fd.get("phone") || "").trim();
    const company = String(fd.get("company") || "").trim();
    const message = String(fd.get("message") || "").trim();

    if (!name || !phone || !company) {
      setError("Name, phone number and company name are required.");
      return;
    }
    setError(null);

    const subject = `Demo request — A3 Logiware (${company})`;
    const body = [
      `Name: ${name}`,
      `Company: ${company}`,
      `Phone: ${phone}`,
      email ? `Email: ${email}` : null,
      message ? `\n${message}` : null,
    ]
      .filter(Boolean)
      .join("\n");

    window.location.href = `mailto:${site.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    setSubmitted(true);
  }

  const waText = encodeURIComponent(
    "Hi! I'd like a demo of A3 Logiware for my logistics business."
  );
  const waHref = `https://wa.me/${site.whatsapp}?text=${waText}`;

  return (
    <section id="contact" className="section bg-canvas">
      <div className="container-px grid gap-12 lg:grid-cols-2">
        {/* Left: pitch + details */}
        <div>
          <span className="eyebrow">Get started</span>
          <h2 className="heading-2 mt-4">Book a demo of A3 Logiware</h2>
          <p className="lead mt-4">
            See how A3 Logiware can run your freight, warehousing and distribution
            from a single platform. Tell us about your operation and our team will
            reach out.
          </p>

          <ul className="mt-8 space-y-4">
            <li className="flex items-center gap-3 text-ink-soft">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange/10 text-orange-dark">
                <Icons.chat className="h-5 w-5" />
              </span>
              <a href={`mailto:${site.email}`} className="font-medium hover:text-orange">
                {site.email}
              </a>
            </li>
            <li className="flex items-center gap-3 text-ink-soft">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky/10 text-sky-dark">
                <Icons.phone className="h-5 w-5" />
              </span>
              <a href={`tel:${site.phone.replace(/[^\d+]/g, "")}`} className="font-medium hover:text-orange">
                {site.phone}
              </a>
            </li>
            {site.salesContacts.map((c) => (
              <li key={c.name} className="flex items-center gap-3 text-ink-soft">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange/10 text-orange-dark">
                  <Icons.users className="h-5 w-5" />
                </span>
                <span className="font-medium">
                  {c.name} · {c.role} —{" "}
                  <a href={`tel:${c.phone.replace(/[^\d+]/g, "")}`} className="hover:text-orange">
                    {c.phone}
                  </a>
                </span>
              </li>
            ))}
          </ul>

          {/* Offices */}
          <div className="mt-8 grid gap-3 sm:grid-cols-3">
            {site.offices.map((o) => (
              <div key={o.label} className="rounded-xl2 border border-ink/5 bg-white p-4 shadow-card">
                <div className="text-xs font-semibold uppercase tracking-wider text-sky-dark">{o.label}</div>
                <div className="mt-1 text-sm font-bold text-ink">{o.city}</div>
                <div className="mt-1 text-xs leading-relaxed text-muted">{o.detail}</div>
              </div>
            ))}
          </div>

          {/* Two demo options */}
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <ScheduleDemoButton className="btn-primary flex-1 justify-center">
              Schedule a demo
            </ScheduleDemoButton>
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-sky flex-1 justify-center"
            >
              <Icons.chat className="h-4 w-4" />
              Chat on WhatsApp
            </a>
          </div>
          <p className="mt-3 text-xs text-muted">
            Prefer to pick a time? Use the scheduler. Want answers now? WhatsApp
            goes straight to our sales team.
          </p>
        </div>

        {/* Right: form */}
        <div className="rounded-xl2 border border-ink/5 bg-white p-7 shadow-card sm:p-8">
          {submitted ? (
            <div className="flex h-full flex-col items-center justify-center py-10 text-center">
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-brand-gradient text-white">
                <Icons.check className="h-7 w-7" />
              </span>
              <h3 className="mt-5 text-xl font-bold text-ink">Almost there!</h3>
              <p className="mt-2 max-w-sm text-sm text-muted">
                Your email app should have opened with the request pre-filled — just
                hit send. No email client?{" "}
                <a href={waHref} target="_blank" rel="noopener noreferrer" className="font-semibold text-sky-dark hover:underline">
                  Message us on WhatsApp
                </a>{" "}
                or write to {site.email}.
              </p>
              <button
                type="button"
                onClick={() => { setSubmitted(false); setError(null); }}
                className="btn-secondary mt-6"
              >
                Send another
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
                  {error}
                </div>
              )}
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Full name" name="name" placeholder="Priya Menon" required />
                <Field label="Work email" name="email" type="email" placeholder="you@company.com" />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Phone" name="phone" type="tel" placeholder="+91 98765 43210" required />
                <Field label="Company name" name="company" placeholder="Malabar Freight Lines" required />
              </div>
              <div>
                <label htmlFor="message" className="mb-1.5 block text-sm font-medium text-ink-soft">
                  How can we help?
                </label>
                <textarea
                  id="message"
                  name="message"
                  rows={4}
                  placeholder="Tell us about your operation — fleet size, warehouses, freight modes…"
                  className="w-full rounded-xl border border-ink/15 bg-white px-4 py-3 text-sm text-ink outline-none transition-colors placeholder:text-muted/60 focus:border-orange focus:ring-2 focus:ring-orange/20"
                />
              </div>
              <button type="submit" className="btn-primary w-full py-3.5 text-base">
                Request my demo
              </button>
              <p className="text-center text-xs text-muted">
                Submitting opens a pre-filled email to {site.email} — nothing is stored
                on this website.
              </p>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}

function Field({
  label,
  name,
  type = "text",
  placeholder,
  required,
}: {
  label: string;
  name: string;
  type?: string;
  placeholder?: string;
  required?: boolean;
}) {
  return (
    <div>
      <label htmlFor={name} className="mb-1.5 block text-sm font-medium text-ink-soft">
        {label}
        {required && <span className="text-orange"> *</span>}
      </label>
      <input
        id={name}
        name={name}
        type={type}
        required={required}
        placeholder={placeholder}
        className="w-full rounded-xl border border-ink/15 bg-white px-4 py-3 text-sm text-ink outline-none transition-colors placeholder:text-muted/60 focus:border-orange focus:ring-2 focus:ring-orange/20"
      />
    </div>
  );
}

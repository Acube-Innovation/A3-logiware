import Link from "next/link";
import { features } from "@/lib/content";
import { Icons } from "./icons";
import { SectionHeader } from "./SectionHeader";

export function Features() {
  return (
    <section
      id="features"
      className="section relative overflow-hidden bg-gradient-to-b from-canvas via-orange/5 to-canvas"
    >
      {/* decorative animated blobs */}
      <div className="pointer-events-none absolute -left-32 top-24 h-80 w-80 rounded-full bg-orange/10 blur-3xl animate-blob" />
      <div className="pointer-events-none absolute -right-32 bottom-12 h-80 w-80 rounded-full bg-sky/10 blur-3xl animate-blob [animation-delay:6s]" />

      <div className="container-px relative">
        <SectionHeader
          eyebrow="Everything in one place"
          title="One platform for every part of your supply chain"
          subtitle="From the loading bay to the customs desk, from fleet to your books — A3 Logiware replaces the patchwork of tools most logistics operators juggle today."
        />

        <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => {
            const Icon = Icons[f.icon];
            return (
              <Link
                key={f.title}
                href={`/features/${f.slug}`}
                className="group flex flex-col rounded-xl2 border border-ink/5 bg-white/90 p-6 shadow-card backdrop-blur-sm transition-all duration-300 hover:-translate-y-1.5 hover:border-orange/30 hover:shadow-card-hover"
              >
                <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-brand-gradient text-white shadow-card transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6 group-hover:animate-pulse-soft">
                  <Icon className="h-6 w-6" />
                </span>
                <h3 className="mt-5 text-lg font-bold text-ink">{f.title}</h3>
                <p className="mt-1.5 text-sm text-muted">{f.description}</p>
                <ul className="mt-4 space-y-2">
                  {f.points.map((p) => (
                    <li key={p} className="flex items-start gap-2 text-sm text-ink-soft">
                      <Icons.check className="mt-0.5 h-4 w-4 shrink-0 text-sky" />
                      <span>{p}</span>
                    </li>
                  ))}
                </ul>
                <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-orange-dark">
                  Learn more
                  <svg className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M5 12h14M13 6l6 6-6 6" />
                  </svg>
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}

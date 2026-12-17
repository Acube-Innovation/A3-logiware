import Link from "next/link";
import { apps } from "@/lib/content";
import { Icons } from "./icons";
import { SectionHeader } from "./SectionHeader";

export function MobileApps() {
  return (
    <section id="apps" className="section">
      <div className="container-px">
        <SectionHeader
          eyebrow={apps.eyebrow}
          title={apps.title}
          subtitle="Give every stakeholder the right tools on their phone — so the work happens wherever they are."
        />

        <div className="mt-14 grid gap-6 md:grid-cols-3">
          {apps.items.map((a) => {
            const Icon = Icons[a.icon];
            return (
              <Link
                key={a.title}
                href={`/apps/${a.slug}`}
                className="group flex flex-col rounded-xl2 border border-ink/5 bg-gradient-to-b from-canvas to-white p-8 text-center shadow-card transition-all duration-300 hover:-translate-y-1.5 hover:shadow-card-hover"
              >
                <span className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-gradient text-white shadow-card transition-transform duration-300 group-hover:scale-110 group-hover:animate-float">
                  <Icon className="h-7 w-7" />
                </span>
                <h3 className="mt-5 text-lg font-bold text-ink">{a.title}</h3>
                <p className="mt-2 text-sm text-muted">{a.text}</p>
                <span className="mt-4 inline-flex items-center justify-center gap-1.5 text-sm font-semibold text-orange-dark">
                  Explore the app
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

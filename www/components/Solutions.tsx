import Link from "next/link";
import { segments } from "@/lib/content";
import { Icons } from "./icons";
import { SectionHeader } from "./SectionHeader";

export function Solutions() {
  return (
    <section id="solutions" className="section relative overflow-hidden">
      <div className="pointer-events-none absolute right-0 top-0 h-96 w-96 rounded-full bg-sky/10 blur-3xl animate-blob" />
      <div className="container-px relative">
        <SectionHeader
          eyebrow="Services we power"
          title="Built for the way logistics really runs"
          subtitle="Road freight, warehousing, packing, air/sea shipping or customs and 3PL — A3 Logiware adapts to your operation."
        />

        <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {segments.map((s) => {
            const Icon = Icons[s.icon];
            return (
              <Link
                key={s.title}
                href={`/solutions/${s.slug}`}
                className="group relative flex min-h-[260px] flex-col justify-end overflow-hidden rounded-xl2 border border-ink/5 p-7 shadow-card transition-all duration-300 hover:-translate-y-1.5 hover:shadow-card-hover"
              >
                {/* background image */}
                <div
                  className="absolute inset-0 bg-cover bg-center transition-transform duration-700 group-hover:scale-110"
                  style={{ backgroundImage: `url(${s.image})` }}
                  aria-hidden="true"
                />
                {/* brand gradient overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-ink/90 via-ink/55 to-ink/10" />
                <div className="absolute inset-0 bg-gradient-to-br from-orange/30 to-sky/30 opacity-0 mix-blend-overlay transition-opacity duration-300 group-hover:opacity-100" />

                <div className="relative">
                  <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-brand-gradient text-white shadow-card transition-transform duration-300 group-hover:scale-110 group-hover:animate-float">
                    <Icon className="h-6 w-6" />
                  </span>
                  <h3 className="mt-4 flex items-center gap-1.5 text-xl font-bold text-white">
                    {s.title}
                    <svg className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M5 12h14M13 6l6 6-6 6" />
                    </svg>
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-white/80">{s.description}</p>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}

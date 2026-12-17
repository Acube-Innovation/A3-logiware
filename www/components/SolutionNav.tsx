import Link from "next/link";
import { segments } from "@/lib/content";
import { Icons } from "./icons";

/** Bottom row linking to the other solution pages (photo + icon + title). */
export function SolutionNav({ currentSlug }: { currentSlug: string }) {
  const others = segments.filter((s) => s.slug !== currentSlug);

  return (
    <section className="section bg-canvas">
      <div className="container-px">
        <h2 className="text-center text-2xl font-bold tracking-tight text-ink sm:text-3xl">
          Explore other services
        </h2>
        <p className="mx-auto mt-3 max-w-xl text-center text-muted">
          See how A3 Logiware fits every kind of logistics operation — jump straight to another service.
        </p>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {others.map((s) => {
            const Icon = Icons[s.icon];
            return (
              <Link
                key={s.slug}
                href={`/solutions/${s.slug}`}
                className="group relative flex min-h-[180px] flex-col justify-end overflow-hidden rounded-xl2 border border-ink/5 p-5 shadow-card transition-all duration-300 hover:-translate-y-1.5 hover:shadow-card-hover"
              >
                <div
                  className="absolute inset-0 bg-cover bg-center transition-transform duration-700 group-hover:scale-110"
                  style={{ backgroundImage: `url(${s.image})` }}
                  aria-hidden="true"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-ink/90 via-ink/55 to-ink/10" />
                <div className="relative">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-brand-gradient text-white shadow-card transition-transform duration-300 group-hover:scale-110">
                    <Icon className="h-5 w-5" />
                  </span>
                  <h3 className="mt-3 flex items-center gap-1.5 text-base font-bold text-white">
                    {s.title}
                    <svg className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M5 12h14M13 6l6 6-6 6" />
                    </svg>
                  </h3>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}

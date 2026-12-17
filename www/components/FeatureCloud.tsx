import Link from "next/link";
import { features } from "@/lib/content";
import { Icons } from "./icons";

/** Tag-cloud of every feature for cross-navigation between feature pages. */
export function FeatureCloud({ currentSlug }: { currentSlug?: string }) {
  // Varied sizes for a "cloud" feel (deterministic, no randomness).
  const sizes = [
    "text-base",
    "text-lg",
    "text-sm",
    "text-xl",
    "text-base",
    "text-lg",
    "text-sm",
    "text-lg",
    "text-base",
    "text-xl",
    "text-sm",
    "text-lg",
  ];

  return (
    <section className="section relative overflow-hidden bg-ink text-white">
      <div className="pointer-events-none absolute -left-20 top-10 h-72 w-72 rounded-full bg-orange/20 blur-3xl animate-blob" />
      <div className="pointer-events-none absolute -right-20 bottom-10 h-72 w-72 rounded-full bg-sky/20 blur-3xl animate-blob [animation-delay:5s]" />

      <div className="container-px relative text-center">
        <span className="eyebrow">
          <Icons.sparkles className="h-3.5 w-3.5" />
          Explore the platform
        </span>
        <h2 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
          One platform, twelve connected modules
        </h2>
        <p className="mx-auto mt-3 max-w-xl text-white/70">
          Jump to any feature — they all share the same data, the same shipments and the same ERPNext backbone.
        </p>

        <div className="mx-auto mt-10 flex max-w-4xl flex-wrap items-center justify-center gap-3">
          {features.map((f, i) => {
            const active = f.slug === currentSlug;
            const Icon = Icons[f.icon];
            return (
              <Link
                key={f.slug}
                href={`/features/${f.slug}`}
                aria-current={active ? "page" : undefined}
                className={`group inline-flex items-center gap-2 rounded-full px-4 py-2 font-semibold transition-all duration-200 ${sizes[i]} ${
                  active
                    ? "bg-brand-gradient text-white shadow-card"
                    : "border border-white/15 bg-white/5 text-white/80 hover:-translate-y-0.5 hover:border-orange/40 hover:bg-white/10 hover:text-white"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0 opacity-80 transition-transform group-hover:scale-110" />
                {f.title}
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}

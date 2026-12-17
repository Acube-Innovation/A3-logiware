import { portals } from "@/lib/content";
import { Icons } from "./icons";

export function Portals() {
  return (
    <section id="portals" className="section relative overflow-hidden bg-ink text-white">
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-ink via-ink/80 to-ink/40" />
      <div className="pointer-events-none absolute -right-24 top-1/4 h-80 w-80 rounded-full bg-orange/20 blur-3xl animate-blob" />
      <div className="pointer-events-none absolute -left-24 bottom-0 h-72 w-72 rounded-full bg-sky/20 blur-3xl animate-blob [animation-delay:6s]" />
      <div className="container-px relative grid items-center gap-12 lg:grid-cols-2">
        <div>
          <span className="eyebrow">{portals.eyebrow}</span>
          <h2 className="mt-4 text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
            {portals.title}
          </h2>
          <p className="mt-4 text-lg leading-relaxed text-white/70">
            {portals.subtitle}
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {portals.points.map((p) => {
            const Icon = Icons[p.icon];
            return (
              <div
                key={p.title}
                className="group rounded-xl2 border border-white/10 bg-white/5 p-6 backdrop-blur-sm transition-all duration-300 hover:-translate-y-1 hover:bg-white/10"
              >
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-brand-gradient text-white transition-transform duration-300 group-hover:scale-110 group-hover:animate-float">
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="mt-4 text-lg font-semibold">{p.title}</h3>
                <p className="mt-1.5 text-sm text-white/65">{p.text}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

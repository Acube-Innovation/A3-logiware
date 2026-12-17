import { platform, site } from "@/lib/content";
import { Icons } from "./icons";
import { SectionHeader } from "./SectionHeader";

export function Platform() {
  return (
    <section
      id="platform"
      className="section relative overflow-hidden bg-gradient-to-b from-canvas via-sky/5 to-canvas"
    >
      <div className="pointer-events-none absolute -left-32 bottom-0 h-80 w-80 rounded-full bg-sky/10 blur-3xl animate-blob [animation-delay:3s]" />
      <div className="container-px relative">
        <SectionHeader
          eyebrow={platform.eyebrow}
          title={platform.title}
          subtitle={platform.subtitle}
        />

        <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {platform.modules.map((m) => {
            const Icon = Icons[m.icon];
            return (
              <div
                key={m.title}
                className="group flex items-start gap-4 rounded-xl2 border border-ink/5 bg-white/90 p-6 shadow-card backdrop-blur-sm transition-all duration-300 hover:-translate-y-1 hover:border-sky/30 hover:shadow-card-hover"
              >
                <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky/10 text-sky-dark transition-transform duration-300 group-hover:scale-110 group-hover:animate-pulse-soft">
                  <Icon className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="text-base font-bold text-ink">{m.title}</h3>
                  <p className="mt-1 text-sm text-muted">{m.text}</p>
                </div>
              </div>
            );
          })}
        </div>

        <p className="mt-10 text-center text-sm text-muted">
          Delivered by{" "}
          <a
            href="https://acubeinnovations.com"
            className="font-semibold text-orange-dark hover:underline"
          >
            Acube Innovations
          </a>{" "}
          — an Official ERPNext Partner. <em>{site.tagline}</em>
        </p>
      </div>
    </section>
  );
}

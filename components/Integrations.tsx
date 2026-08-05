import { integrations, type IntegrationItem } from "@/lib/content";
import { SectionHeader } from "./SectionHeader";

export function Integrations() {
  return (
    <section id="integrations" className="section relative overflow-hidden">
      <div className="pointer-events-none absolute -left-24 top-1/4 h-72 w-72 rounded-full bg-orange/10 blur-3xl animate-blob" />
      <div className="pointer-events-none absolute -right-24 bottom-0 h-72 w-72 rounded-full bg-sky/10 blur-3xl animate-blob [animation-delay:5s]" />

      <div className="container-px relative">
        <SectionHeader
          eyebrow={integrations.eyebrow}
          title={integrations.title}
          subtitle="Tracking, compliance, analytics and messaging — A3 Logiware plugs into the services you rely on, with open REST APIs for everything else."
        />

        <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {integrations.groups.map((g) => (
            <div
              key={g.name}
              className="rounded-xl2 border border-ink/5 bg-white/90 p-6 shadow-card backdrop-blur-sm"
            >
              <h3 className="text-sm font-bold uppercase tracking-wider text-orange-dark">
                {g.name}
              </h3>
              <ul className="mt-4 flex flex-col gap-2.5">
                {g.items.map((item) => (
                  <li
                    key={item.name}
                    className="group flex items-center gap-2.5 rounded-full border border-ink/10 bg-white px-3 py-1.5 text-sm font-medium text-ink-soft transition-all duration-200 hover:-translate-y-0.5 hover:border-orange/30 hover:shadow-card"
                  >
                    <Badge item={item} />
                    <span>{item.name}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Badge({ item }: { item: IntegrationItem }) {
  if (item.logo) {
    return (
      <span className="flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-ink/5 bg-white transition-transform duration-200 group-hover:scale-110">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={item.logo} alt="" aria-hidden="true" className="h-4 w-4 object-contain" />
      </span>
    );
  }

  const color = item.color ?? "#5B6472";
  const initial = item.name.replace(/[^A-Za-z0-9]/g, "").charAt(0).toUpperCase();
  return (
    <span
      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border text-[11px] font-bold transition-transform duration-200 group-hover:scale-110"
      style={{ color, backgroundColor: `${color}1A`, borderColor: `${color}33` }}
    >
      {initial}
    </span>
  );
}

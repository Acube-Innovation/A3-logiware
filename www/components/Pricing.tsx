import { engagementModels, pricing, type Plan } from "@/lib/content";
import { Icons } from "./icons";
import { SectionHeader } from "./SectionHeader";

const usd = (n: number) => `$${n.toLocaleString("en-US")}`;

export function Pricing() {
  return (
    <section id="pricing" className="section relative overflow-hidden bg-gradient-to-b from-canvas via-orange/5 to-canvas">
      <div className="pointer-events-none absolute right-0 top-1/4 h-80 w-80 rounded-full bg-orange/10 blur-3xl animate-blob" />
      <div className="pointer-events-none absolute -left-24 bottom-0 h-72 w-72 rounded-full bg-sky/10 blur-3xl animate-blob [animation-delay:5s]" />
      <div className="container-px relative">
        <SectionHeader
          eyebrow="Pricing"
          title="Implementation packages for every scale"
          subtitle="Three ready-made packages combining logistics, warehousing, transportation and customer engagement — or a dedicated build shaped around your workflows."
        />

        {/* Package cards */}
        <div className="mt-12 grid items-stretch gap-6 md:grid-cols-2 xl:grid-cols-4">
          {pricing.map((p) => (
            <PlanCard key={p.name} plan={p} />
          ))}
        </div>

        {/* Ongoing engagement models */}
        <div className="mx-auto mt-16 max-w-5xl">
          <h3 className="text-center text-xl font-bold text-ink sm:text-2xl">
            Ongoing engagement models
          </h3>
          <p className="mx-auto mt-2 max-w-2xl text-center text-sm text-muted">
            After go-live, keep a dedicated ERPNext team behind your operation — from
            resource augmentation to a full strategic partnership.
          </p>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {engagementModels.map((m) => (
              <div key={m.name} className="flex flex-col rounded-xl2 border border-ink/5 bg-white p-6 shadow-card transition-all duration-300 hover:-translate-y-1 hover:shadow-card-hover">
                <h4 className="text-sm font-bold leading-snug text-ink">{m.name}</h4>
                <div className="mt-3 flex items-baseline gap-1">
                  <span className="text-2xl font-extrabold text-ink">{usd(m.monthly)}</span>
                  <span className="text-xs text-muted">/month</span>
                </div>
                <p className="mt-3 text-xs leading-relaxed text-muted">{m.description}</p>
                <ul className="mt-4 flex-1 space-y-2">
                  {m.bullets.map((b) => (
                    <li key={b} className="flex items-start gap-2 text-xs text-ink-soft">
                      <Icons.check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <p className="mt-10 text-center text-sm text-muted">
          One-time implementation pricing in USD, exclusive of taxes. Need something specific?{" "}
          <a href="#contact" className="font-semibold text-orange-dark hover:underline">Contact us</a> for a tailored quote.
        </p>
      </div>
    </section>
  );
}

function PlanCard({ plan }: { plan: Plan }) {
  return (
    <div className={`relative flex flex-col rounded-xl2 border p-7 shadow-card transition-all duration-200 ${plan.highlight ? "border-orange/40 bg-white ring-2 ring-orange/30 xl:-translate-y-3" : "border-ink/5 bg-white"}`}>
      {plan.highlight && (
        <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-brand-gradient px-4 py-1 text-xs font-bold uppercase tracking-wider text-white shadow-card">Most popular</span>
      )}

      <h3 className="text-xl font-bold text-ink">{plan.name}</h3>
      <p className="mt-2 text-sm text-muted">{plan.blurb}</p>

      <div className="mt-6 min-h-[62px]">
        {plan.price != null ? (
          <>
            <div className="flex items-baseline gap-1">
              <span className="text-4xl font-extrabold text-ink">{usd(plan.price)}</span>
            </div>
            <p className="mt-1 text-xs text-muted">one-time implementation</p>
          </>
        ) : (
          <>
            <div className="flex items-baseline gap-1">
              <span className="text-4xl font-extrabold text-ink">Custom</span>
            </div>
            <p className="mt-1 text-xs text-muted">Scoped to your operation — let&apos;s talk.</p>
          </>
        )}
      </div>

      <ul className="mt-6 flex-1 space-y-2.5">
        {plan.features.map((f) => (
          <li key={f} className="flex items-start gap-2.5 text-sm text-ink-soft">
            <Icons.check className="mt-0.5 h-4 w-4 shrink-0 text-sky" />
            <span>{f}</span>
          </li>
        ))}
      </ul>

      <a href="#contact" className={`mt-8 w-full justify-center ${plan.highlight ? "btn-primary" : "btn-secondary"}`}>
        {plan.cta}
      </a>
    </div>
  );
}

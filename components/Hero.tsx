import { hero, site, stats } from "@/lib/content";
import { Icons } from "./icons";
import { LogoMark } from "./Logo";
import { HeroSlider } from "./HeroSlider";
import { ScheduleDemoButton } from "./DemoScheduler";

export function Hero() {
  return (
    <section id="top" className="relative overflow-hidden pt-[72px]">
      <HeroSlider />
      <div className="container-px grid items-center gap-14 py-16 sm:py-24 lg:grid-cols-2 lg:gap-10">
        {/* Copy */}
        <div className="animate-fade-up">
          <span className="eyebrow-sky">
            <Icons.shield className="h-3.5 w-3.5 animate-pulse-soft" />
            {hero.eyebrow}
          </span>

          <h1 className="mt-6 text-4xl font-extrabold leading-[1.08] tracking-tight text-white [text-shadow:0_2px_18px_rgba(0,0,0,0.35)] sm:text-5xl lg:text-[3.4rem]">
            {hero.title}
          </h1>

          <p className="mt-6 max-w-xl text-lg leading-relaxed text-white/90 [text-shadow:0_1px_10px_rgba(0,0,0,0.3)]">
            {hero.subtitle}
          </p>

          <ul className="mt-7 space-y-2.5">
            {hero.bullets.map((b) => (
              <li key={b} className="flex items-center gap-3 text-white">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/20 text-white ring-1 ring-white/30 backdrop-blur-sm">
                  <Icons.check className="h-4 w-4" />
                </span>
                <span className="font-semibold [text-shadow:0_1px_8px_rgba(0,0,0,0.3)]">{b}</span>
              </li>
            ))}
          </ul>

          <div className="mt-9 flex flex-wrap items-center gap-3">
            <ScheduleDemoButton className="btn-primary px-7 py-3.5 text-base">
              {site.ctaPrimary}
            </ScheduleDemoButton>
            <a href="/#features" className="btn-sky px-7 py-3.5 text-base">
              <Icons.sparkles className="h-4 w-4" />
              {site.ctaSecondary}
            </a>
          </div>
        </div>

        {/* Visual mockup placeholder */}
        <div className="animate-fade-up [animation-delay:120ms]">
          <DashboardMock />
        </div>
      </div>

      {/* Stats strip */}
      <div className="border-t border-ink/5 bg-white/60 backdrop-blur-sm">
        <div className="container-px grid grid-cols-2 gap-6 py-8 lg:grid-cols-4">
          {stats.map((s) => (
            <div key={s.label} className="text-center sm:text-left">
              <div className="text-2xl font-extrabold text-ink sm:text-3xl">{s.value}</div>
              <div className="mt-1 text-sm text-muted">{s.label}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/** Stylized product preview built from primitives (no image asset needed). */
function DashboardMock() {
  return (
    <div className="relative mx-auto max-w-lg">
      <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-sky/20 blur-2xl" />
      <div className="absolute -bottom-8 -left-8 h-28 w-28 rounded-full bg-orange/20 blur-2xl" />

      <div className="relative rounded-xl2 border border-ink/5 bg-white p-5 shadow-card">
        {/* window chrome */}
        <div className="mb-4 flex items-center gap-2">
          <span className="h-3 w-3 rounded-full bg-orange/70" />
          <span className="h-3 w-3 rounded-full bg-orange-light/70" />
          <span className="h-3 w-3 rounded-full bg-sky/70" />
          <div className="ml-3 flex items-center gap-1.5 text-xs font-semibold text-muted">
            <LogoMark className="h-4 w-4" /> A3 Logiware · Control Tower
          </div>
        </div>

        {/* KPI cards */}
        <div className="grid grid-cols-3 gap-3">
          {[
            { k: "On-time", v: "96%", c: "bg-orange/10 text-orange-dark" },
            { k: "In transit", v: "128", c: "bg-sky/10 text-sky-dark" },
            { k: "Fleet use", v: "82%", c: "bg-ink/5 text-ink" },
          ].map((m) => (
            <div key={m.k} className="rounded-lg border border-ink/5 p-3">
              <div className="text-[11px] font-medium text-muted">{m.k}</div>
              <div className={`mt-1 inline-block rounded px-1.5 text-lg font-bold ${m.c}`}>{m.v}</div>
            </div>
          ))}
        </div>

        {/* fake bar chart */}
        <div className="mt-4 rounded-lg border border-ink/5 p-4">
          <div className="mb-3 flex items-center justify-between text-xs font-semibold text-muted">
            <span>Shipments · this week</span>
            <span className="text-orange">▲ 18%</span>
          </div>
          <div className="flex h-24 items-end gap-2">
            {[40, 62, 50, 78, 66, 90, 72].map((h, i) => (
              <div
                key={i}
                className="flex-1 rounded-t bg-brand-gradient"
                style={{ height: `${h}%` }}
              />
            ))}
          </div>
        </div>

        {/* shipment rows */}
        <div className="mt-4 space-y-2">
          {[
            { r: "TRK-2041 · Kochi → Chennai", s: "In transit", c: "text-sky-dark bg-sky/10" },
            { r: "AWB 618-2249 · DXB → COK", s: "Customs hold", c: "text-orange-dark bg-orange/10" },
          ].map((row) => (
            <div key={row.r} className="flex items-center justify-between rounded-lg border border-ink/5 px-3 py-2">
              <span className="text-sm font-medium text-ink-soft">{row.r}</span>
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${row.c}`}>{row.s}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

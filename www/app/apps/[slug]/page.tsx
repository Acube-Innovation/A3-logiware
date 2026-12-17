import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { FeatureCloud } from "@/components/FeatureCloud";
import { PhoneScreen } from "@/components/PhoneScreen";
import { ScheduleDemoButton } from "@/components/DemoScheduler";
import { Icons } from "@/components/icons";
import { apps, getAppPage, site, type AppBlock } from "@/lib/content";

export function generateStaticParams() {
  return apps.items.map((a) => ({ slug: a.slug }));
}

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const data = getAppPage(params.slug);
  if (!data) return {};
  const { app, page } = data;
  return {
    title: `${app.title} — ${site.name}`,
    description: page.tagline,
    openGraph: { title: `${app.title} — ${site.name}`, description: page.tagline, images: [page.heroImage] },
  };
}

export default function AppPage({ params }: { params: { slug: string } }) {
  const data = getAppPage(params.slug);
  if (!data) notFound();
  const { app, page } = data;
  const Icon = Icons[app.icon];

  return (
    <>
      <Navbar />
      <main>
        {/* Header */}
        <header className="relative overflow-hidden pt-[72px] text-white">
          <div className="absolute inset-0 -z-10 bg-cover bg-center" style={{ backgroundImage: `url(${page.heroImage})` }} aria-hidden="true" />
          <div className="absolute inset-0 -z-10 bg-gradient-to-br from-orange/70 via-ink/60 to-sky/70 mix-blend-multiply" />
          <div className="absolute inset-0 -z-10 bg-ink/55" />
          <div className="absolute inset-0 -z-10 bg-gradient-to-r from-ink/85 via-ink/55 to-ink/25" />
          <div className="pointer-events-none absolute -left-20 top-10 -z-10 h-72 w-72 rounded-full bg-sky/40 blur-3xl animate-blob" />

          <div className="container-px py-16 sm:py-24">
            <nav className="mb-6 flex items-center gap-2 text-sm text-white/70">
              <Link href="/" className="hover:text-white">Home</Link>
              <span>/</span>
              <Link href="/#apps" className="hover:text-white">Apps</Link>
              <span>/</span>
              <span className="text-white">{app.title}</span>
            </nav>
            <div className="max-w-3xl">
              <span className="eyebrow">
                <Icon className="h-4 w-4" />
                {page.eyebrow}
              </span>
              <h1 className="mt-6 text-4xl font-extrabold leading-[1.1] tracking-tight [text-shadow:0_2px_18px_rgba(0,0,0,0.35)] sm:text-5xl">
                {app.title}
              </h1>
              <p className="mt-5 max-w-2xl text-lg leading-relaxed text-white/90 [text-shadow:0_1px_10px_rgba(0,0,0,0.3)]">
                {page.tagline}
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <ScheduleDemoButton className="btn-primary px-7 py-3.5 text-base">{site.ctaPrimary}</ScheduleDemoButton>
                <Link href="/#apps" className="btn-sky px-7 py-3.5 text-base">
                  <Icons.sparkles className="h-4 w-4" /> All mobile apps
                </Link>
              </div>
            </div>
          </div>
        </header>

        {/* Square-boxed feature icons */}
        <section className="section">
          <div className="container-px">
            <h2 className="text-center text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              What&apos;s inside the {app.title}
            </h2>
            <div className="mx-auto mt-10 grid max-w-4xl grid-cols-3 gap-5 sm:grid-cols-6">
              {page.highlights.map((h) => {
                const HIcon = Icons[h.icon];
                return (
                  <div key={h.label} className="flex flex-col items-center gap-3 text-center">
                    <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-gradient text-white shadow-card transition-transform duration-300 hover:scale-110 hover:animate-float">
                      <HIcon className="h-7 w-7" />
                    </span>
                    <span className="text-sm font-semibold text-ink">{h.label}</span>
                  </div>
                );
              })}
            </div>
            <p className="mx-auto mt-10 max-w-3xl text-center text-lg leading-relaxed text-ink-soft">{page.intro}</p>
          </div>
        </section>

        {/* Alternating screenshot + explanation blocks */}
        {page.blocks.map((block, i) => (
          <Block key={block.heading} block={block} flip={i % 2 === 1} index={i} />
        ))}

        {/* CTA */}
        <section className="section pt-0">
          <div className="container-px">
            <div className="relative overflow-hidden rounded-xl2 bg-brand-gradient px-8 py-12 text-center shadow-card sm:px-16">
              <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/15 blur-2xl" />
              <h2 className="relative text-2xl font-extrabold text-white sm:text-3xl">Put the {app.title} in every hand</h2>
              <p className="relative mx-auto mt-3 max-w-lg text-white/90">Book a walkthrough and we&apos;ll show you the full mobile experience.</p>
              <div className="relative mt-6 flex justify-center">
                <ScheduleDemoButton className="btn bg-white px-7 py-3.5 text-base font-semibold text-orange-dark hover:bg-white/90">
                  {site.ctaPrimary}
                </ScheduleDemoButton>
              </div>
            </div>
          </div>
        </section>

        {/* Cloud links to features */}
        <FeatureCloud />
      </main>
      <Footer />
    </>
  );
}

function Block({ block, flip, index }: { block: AppBlock; flip: boolean; index: number }) {
  return (
    <section className="section pt-0">
      <div className="container-px">
        <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
          <div className={flip ? "lg:order-2" : ""}>
            <span className="text-sm font-semibold uppercase tracking-wider text-sky-dark">Screen {index + 1} of 5</span>
            <h2 className="heading-2 mt-2">{block.heading}</h2>
            <p className="lead mt-4">{block.body}</p>
            <ul className="mt-6 space-y-3">
              {block.bullets.map((b) => (
                <li key={b} className="flex items-start gap-3 text-ink-soft">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-orange/10 text-orange-dark">
                    <Icons.check className="h-4 w-4" />
                  </span>
                  <span className="font-medium">{b}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className={`flex justify-center ${flip ? "lg:order-1" : ""}`}>
            <PhoneScreen screen={block.screen} />
          </div>
        </div>
      </div>
    </section>
  );
}

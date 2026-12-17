import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { FeatureCloud } from "@/components/FeatureCloud";
import { FeatureMock } from "@/components/FeatureMock";
import { Icons } from "@/components/icons";
import { features, getFeaturePage, site, type FeatureBlock } from "@/lib/content";

export function generateStaticParams() {
  return features.map((f) => ({ slug: f.slug }));
}

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const data = getFeaturePage(params.slug);
  if (!data) return {};
  const { feature, page } = data;
  return {
    title: `${feature.title} — ${site.name}`,
    description: page.tagline,
    openGraph: {
      title: `${feature.title} — ${site.name}`,
      description: page.tagline,
      images: [page.heroImage],
    },
  };
}

export default function FeaturePage({ params }: { params: { slug: string } }) {
  const data = getFeaturePage(params.slug);
  if (!data) notFound();
  const { feature, page } = data;
  const Icon = Icons[feature.icon];

  return (
    <>
      <Navbar />
      <main>
        {/* Header */}
        <header className="relative overflow-hidden pt-[72px] text-white">
          <div
            className="absolute inset-0 -z-10 bg-cover bg-center"
            style={{ backgroundImage: `url(${page.heroImage})` }}
            aria-hidden="true"
          />
          <div className="absolute inset-0 -z-10 bg-gradient-to-br from-orange/70 via-ink/60 to-sky/70 mix-blend-multiply" />
          <div className="absolute inset-0 -z-10 bg-ink/55" />
          <div className="absolute inset-0 -z-10 bg-gradient-to-r from-ink/85 via-ink/55 to-ink/25" />
          <div className="pointer-events-none absolute -left-20 top-10 -z-10 h-72 w-72 rounded-full bg-orange/40 blur-3xl animate-blob" />

          <div className="container-px py-16 sm:py-24">
            <nav className="mb-6 flex items-center gap-2 text-sm text-white/70">
              <Link href="/" className="hover:text-white">Home</Link>
              <span>/</span>
              <Link href="/#features" className="hover:text-white">Features</Link>
              <span>/</span>
              <span className="text-white">{feature.title}</span>
            </nav>

            <div className="max-w-3xl">
              <span className="eyebrow">
                <Icon className="h-4 w-4" />
                {page.eyebrow}
              </span>
              <h1 className="mt-6 text-4xl font-extrabold leading-[1.1] tracking-tight [text-shadow:0_2px_18px_rgba(0,0,0,0.35)] sm:text-5xl">
                {feature.title}
              </h1>
              <p className="mt-5 max-w-2xl text-lg leading-relaxed text-white/90 [text-shadow:0_1px_10px_rgba(0,0,0,0.3)]">
                {page.tagline}
              </p>

              <div className="mt-7 flex flex-wrap gap-3">
                <a href="/#contact" className="btn-primary px-7 py-3.5 text-base">
                  {site.ctaPrimary}
                </a>
                <Link
                  href="/#features"
                  className="btn border border-white/40 bg-white/10 px-7 py-3.5 text-base font-semibold text-white backdrop-blur-md transition-all hover:bg-white/20"
                >
                  All features
                </Link>
              </div>

              <div className="mt-8 flex flex-wrap gap-2.5">
                {page.outcomes.map((o) => (
                  <span key={o} className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-sm font-medium text-white backdrop-blur-sm">
                    <Icons.check className="h-4 w-4 text-orange-light" /> {o}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </header>

        {/* Intro */}
        <section className="section">
          <div className="container-px">
            <p className="mx-auto max-w-3xl text-center text-xl leading-relaxed text-ink-soft">
              {page.intro}
            </p>
          </div>
        </section>

        {/* Alternating content + media blocks */}
        {page.blocks.map((block, i) => (
          <Block key={block.heading} block={block} flip={i % 2 === 1} index={i} />
        ))}

        {/* CTA */}
        <section className="section pt-0">
          <div className="container-px">
            <div className="relative overflow-hidden rounded-xl2 bg-brand-gradient px-8 py-12 text-center shadow-card sm:px-16">
              <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/15 blur-2xl" />
              <h2 className="relative text-2xl font-extrabold text-white sm:text-3xl">
                See {feature.title} in action
              </h2>
              <p className="relative mx-auto mt-3 max-w-lg text-white/90">
                Book a personalised walkthrough and we&apos;ll show you exactly how it fits your operation.
              </p>
              <a href="/#contact" className="btn relative mt-6 bg-white px-7 py-3.5 text-base font-semibold text-orange-dark hover:bg-white/90">
                {site.ctaPrimary}
              </a>
            </div>
          </div>
        </section>

        {/* Cross-navigation cloud */}
        <FeatureCloud currentSlug={params.slug} />
      </main>
      <Footer />
    </>
  );
}

function Block({ block, flip, index }: { block: FeatureBlock; flip: boolean; index: number }) {
  const media =
    block.media.kind === "mock" ? (
      <FeatureMock media={block.media} />
    ) : (
      <div className="relative overflow-hidden rounded-xl2 shadow-card">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={block.media.src} alt={block.media.alt} className="h-full max-h-[380px] w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-tr from-ink/30 to-transparent" />
      </div>
    );

  return (
    <section className={`section pt-0 ${index === 0 ? "" : ""}`}>
      <div className="container-px">
        <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
          <div className={flip ? "lg:order-2" : ""}>
            <h2 className="heading-2">{block.heading}</h2>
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
          <div className={flip ? "lg:order-1" : ""}>{media}</div>
        </div>
      </div>
    </section>
  );
}

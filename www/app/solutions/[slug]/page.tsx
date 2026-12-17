import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { SolutionNav } from "@/components/SolutionNav";
import { Icons } from "@/components/icons";
import { features, getSolutionPage, segments, site } from "@/lib/content";

export function generateStaticParams() {
  return segments.map((s) => ({ slug: s.slug }));
}

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const data = getSolutionPage(params.slug);
  if (!data) return {};
  const { segment, page } = data;
  return {
    title: `${segment.title} — Solutions — ${site.name}`,
    description: page.tagline,
    openGraph: {
      title: `${segment.title} — ${site.name}`,
      description: page.tagline,
      images: [page.heroImage],
    },
  };
}

export default function SolutionPage({ params }: { params: { slug: string } }) {
  const data = getSolutionPage(params.slug);
  if (!data) notFound();
  const { segment, page } = data;
  const Icon = Icons[segment.icon];
  const related = page.relatedFeatures
    .map((slug) => features.find((f) => f.slug === slug))
    .filter((f): f is NonNullable<typeof f> => Boolean(f));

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
          <div className="pointer-events-none absolute -left-20 top-10 -z-10 h-72 w-72 rounded-full bg-orange/40 blur-3xl animate-blob" />

          <div className="container-px py-16 sm:py-24">
            <nav className="mb-6 flex items-center gap-2 text-sm text-white/70">
              <Link href="/" className="hover:text-white">Home</Link>
              <span>/</span>
              <Link href="/#solutions" className="hover:text-white">Solutions</Link>
              <span>/</span>
              <span className="text-white">{segment.title}</span>
            </nav>

            <div className="max-w-3xl">
              <span className="eyebrow">
                <Icon className="h-4 w-4" />
                {page.eyebrow}
              </span>
              <h1 className="mt-6 text-4xl font-extrabold leading-[1.1] tracking-tight [text-shadow:0_2px_18px_rgba(0,0,0,0.35)] sm:text-5xl">
                {segment.title}
              </h1>
              <p className="mt-5 max-w-2xl text-lg leading-relaxed text-white/90 [text-shadow:0_1px_10px_rgba(0,0,0,0.3)]">
                {page.tagline}
              </p>
              <div className="mt-6 flex items-center gap-4 text-sm text-white/80">
                <span className="inline-flex items-center gap-1.5">
                  <Icons.building className="h-4 w-4 text-orange-light" /> A3 Logiware
                </span>
                <span>·</span>
                <span>{page.readTime}</span>
              </div>
            </div>
          </div>
        </header>

        {/* Article body */}
        <article className="section">
          <div className="container-px">
            <div className="mx-auto max-w-3xl">
              {/* Intro */}
              {page.intro.map((p, i) => (
                <p key={i} className={`text-lg leading-relaxed text-ink-soft ${i > 0 ? "mt-5" : ""}`}>
                  {p}
                </p>
              ))}

              {/* Challenges → answers */}
              <h2 className="heading-2 mt-14">{page.challengesTitle}</h2>
              <div className="mt-7 space-y-5">
                {page.challenges.map((c, i) => (
                  <div key={i} className="rounded-xl2 border border-ink/5 bg-canvas p-6 shadow-card sm:p-7">
                    <div className="flex items-start gap-3">
                      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-orange/15 text-sm font-bold text-orange-dark">
                        {i + 1}
                      </span>
                      <div>
                        <h3 className="text-lg font-bold text-ink">
                          <span className="text-orange-dark">Problem:</span> {c.problem}
                        </h3>
                        <p className="mt-2 leading-relaxed text-muted">
                          <span className="font-semibold text-sky-dark">How A3 Logiware helps — </span>
                          {c.answer}
                        </p>
                        <ul className="mt-4 space-y-2">
                          {c.bullets.map((b) => (
                            <li key={b} className="flex items-start gap-2.5 text-sm text-ink-soft">
                              <Icons.check className="mt-0.5 h-4 w-4 shrink-0 text-sky" />
                              <span>{b}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Narrative sections */}
              {page.sections.map((s) => (
                <div key={s.heading} className="mt-12">
                  <h2 className="heading-2">{s.heading}</h2>
                  <p className="lead mt-4">{s.body}</p>
                  <ul className="mt-5 space-y-2.5">
                    {s.bullets.map((b) => (
                      <li key={b} className="flex items-start gap-3 text-ink-soft">
                        <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-orange/10 text-orange-dark">
                          <Icons.check className="h-4 w-4" />
                        </span>
                        <span className="font-medium">{b}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}

              {/* Results */}
              <div className="mt-12 rounded-xl2 border border-ink/5 bg-gradient-to-br from-orange/5 to-sky/5 p-7">
                <h2 className="text-xl font-bold text-ink">Results you can expect</h2>
                <div className="mt-4 flex flex-wrap gap-2.5">
                  {page.results.map((r) => (
                    <span key={r} className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-sm font-semibold text-ink-soft shadow-sm ring-1 ring-ink/5">
                      <Icons.check className="h-4 w-4 text-orange" /> {r}
                    </span>
                  ))}
                </div>
              </div>

              {/* Related features */}
              {related.length > 0 && (
                <div className="mt-12">
                  <h2 className="text-xl font-bold text-ink">Features that power this</h2>
                  <div className="mt-4 flex flex-wrap gap-2.5">
                    {related.map((f) => {
                      const FIcon = Icons[f.icon];
                      return (
                        <Link
                          key={f.slug}
                          href={`/features/${f.slug}`}
                          className="group inline-flex items-center gap-2 rounded-full border border-ink/10 bg-white px-3.5 py-2 text-sm font-medium text-ink-soft transition-all hover:-translate-y-0.5 hover:border-orange/30 hover:shadow-card"
                        >
                          <span className="flex h-6 w-6 items-center justify-center rounded-md bg-brand-gradient text-white">
                            <FIcon className="h-3.5 w-3.5" />
                          </span>
                          {f.title}
                        </Link>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* CTA */}
              <div className="mt-14 rounded-xl2 bg-brand-gradient px-8 py-10 text-center shadow-card">
                <h2 className="text-2xl font-extrabold text-white">See it for your operation</h2>
                <p className="mx-auto mt-2 max-w-lg text-white/90">
                  Book a walkthrough tailored to {segment.title.toLowerCase()} and we&apos;ll map A3 Logiware to your operation.
                </p>
                <a href="/#contact" className="btn mt-6 bg-white px-7 py-3.5 text-base font-semibold text-orange-dark hover:bg-white/90">
                  {site.ctaPrimary}
                </a>
              </div>
            </div>
          </div>
        </article>

        {/* Other solutions */}
        <SolutionNav currentSlug={params.slug} />
      </main>
      <Footer />
    </>
  );
}

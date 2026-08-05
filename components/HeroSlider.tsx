"use client";

import { useEffect, useState } from "react";

// Brand-gradient placeholder art. Swap for real logistics photography by
// dropping /public/images/hero-{1..4}.jpg (port, fleet, warehouse, air cargo)
// and updating these paths.
const IMAGES = [
  "/images/hero-1.svg",
  "/images/hero-2.svg",
  "/images/hero-3.svg",
  "/images/hero-4.svg",
];

/**
 * Full-bleed background slider for the hero.
 * Cross-fades between low-opacity logistics visuals, tinted with the brand
 * orange/blue gradient so text stays readable.
 */
export function HeroSlider() {
  const [active, setActive] = useState(0);

  useEffect(() => {
    const id = setInterval(
      () => setActive((i) => (i + 1) % IMAGES.length),
      5500
    );
    return () => clearInterval(id);
  }, []);

  return (
    <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      {/* Image layers */}
      {IMAGES.map((src, i) => (
        <div
          key={src}
          className={`absolute inset-0 bg-cover bg-center transition-opacity duration-[2000ms] ease-in-out ${
            i === active ? "opacity-100 animate-kenburns" : "opacity-0"
          }`}
          style={{ backgroundImage: `url(${src})` }}
          aria-hidden="true"
        />
      ))}

      {/* Brand color tint (keeps the orange/blue identity) */}
      <div className="absolute inset-0 bg-gradient-to-br from-orange/70 via-ink/55 to-sky/70 mix-blend-multiply" />
      {/* Dark scrim for overall contrast */}
      <div className="absolute inset-0 bg-ink/55" />
      {/* Stronger scrim on the left where the headline sits */}
      <div className="absolute inset-0 bg-gradient-to-r from-ink/85 via-ink/55 to-ink/25" />
      {/* Subtle vertical depth */}
      <div className="absolute inset-0 bg-gradient-to-b from-ink/30 via-transparent to-ink/45" />

      {/* Animated color blobs */}
      <div className="absolute -left-24 top-10 h-72 w-72 rounded-full bg-orange/40 blur-3xl animate-blob" />
      <div className="absolute right-0 top-1/3 h-80 w-80 rounded-full bg-sky/40 blur-3xl animate-blob [animation-delay:4s]" />
      <div className="absolute bottom-0 left-1/3 h-72 w-72 rounded-full bg-orange-light/30 blur-3xl animate-blob [animation-delay:8s]" />

      {/* Slide indicators */}
      <div className="absolute bottom-28 left-1/2 flex -translate-x-1/2 gap-2 sm:left-auto sm:right-10 sm:translate-x-0">
        {IMAGES.map((_, i) => (
          <span
            key={i}
            className={`h-1.5 rounded-full transition-all duration-500 ${
              i === active ? "w-6 bg-orange" : "w-1.5 bg-white/50"
            }`}
          />
        ))}
      </div>
    </div>
  );
}

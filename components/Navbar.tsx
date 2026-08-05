"use client";

import { useEffect, useState } from "react";
import { Logo } from "./Logo";
import { nav, site } from "@/lib/content";
import { ScheduleDemoButton } from "./DemoScheduler";

export function Navbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${
        scrolled
          ? "border-b border-ink/5 bg-white/85 backdrop-blur-md"
          : "bg-transparent"
      }`}
    >
      <nav className="container-px flex h-[72px] items-center justify-between">
        <Logo light={!scrolled} />

        <div className="hidden items-center gap-8 lg:flex">
          {nav.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className={`text-sm font-medium transition-colors hover:text-orange ${
                scrolled ? "text-ink-soft" : "text-white/90"
              }`}
            >
              {item.label}
            </a>
          ))}
        </div>

        <div className="hidden items-center gap-3 lg:flex">
          <ScheduleDemoButton className="btn-primary">
            {site.ctaPrimary}
          </ScheduleDemoButton>
        </div>

        <button
          type="button"
          aria-label="Toggle menu"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className={`inline-flex h-10 w-10 items-center justify-center rounded-lg lg:hidden ${
            scrolled || open ? "text-ink" : "text-white"
          }`}
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
            {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
          </svg>
        </button>
      </nav>

      {/* Mobile menu */}
      {open && (
        <div className="border-t border-ink/5 bg-white lg:hidden">
          <div className="container-px flex flex-col gap-1 py-4">
            {nav.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className="rounded-lg px-3 py-3 text-base font-medium text-ink-soft hover:bg-canvas"
              >
                {item.label}
              </a>
            ))}
            <ScheduleDemoButton className="btn-primary mt-2 w-full justify-center">
              {site.ctaPrimary}
            </ScheduleDemoButton>
          </div>
        </div>
      )}
    </header>
  );
}

"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { Icons } from "./icons";
import { site } from "@/lib/content";

const SLOTS = [
  { label: "9:00 AM", h: 9 },
  { label: "10:00 AM", h: 10 },
  { label: "11:00 AM", h: 11 },
  { label: "12:00 PM", h: 12 },
  { label: "1:00 PM", h: 13 },
  { label: "2:00 PM", h: 14 },
  { label: "3:00 PM", h: 15 },
  { label: "4:00 PM", h: 16 },
  { label: "5:00 PM", h: 17 },
];

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

function startOfDay(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}
function pad(n: number) {
  return String(n).padStart(2, "0");
}

/** A button that opens a popup calendar to schedule a demo. */
export function ScheduleDemoButton({
  className = "btn-primary",
  children = "Schedule a demo",
}: {
  className?: string;
  children?: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={className}>
        <Icons.calendar className="h-4 w-4" />
        {children}
      </button>
      {open && <SchedulerModal onClose={() => setOpen(false)} />}
    </>
  );
}

function SchedulerModal({ onClose }: { onClose: () => void }) {
  const today = useMemo(() => startOfDay(new Date()), []);
  const now = useMemo(() => new Date(), []); // current time — for gating today's slots
  const lastSlotHour = SLOTS[SLOTS.length - 1].h;
  const [view, setView] = useState({ y: today.getFullYear(), m: today.getMonth() });
  const [date, setDate] = useState<Date | null>(null);
  const [time, setTime] = useState<{ label: string; h: number } | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const [mounted, setMounted] = useState(false);

  // Lock body scroll + Escape to close, and flag mount for the portal
  useEffect(() => {
    setMounted(true);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  const firstWeekday = new Date(view.y, view.m, 1).getDay();
  const daysInMonth = new Date(view.y, view.m + 1, 0).getDate();
  const cells: (Date | null)[] = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => new Date(view.y, view.m, i + 1)),
  ];

  const atFirstAllowedMonth = view.y === today.getFullYear() && view.m === today.getMonth();

  const isToday = (d: Date) => d.getTime() === today.getTime();

  /** A slot is only bookable in the FUTURE. For today, its hour must be past the
      current hour (at 2:00 PM the earliest slot is 3:00 PM). */
  function isSlotDisabled(d: Date | null, slotHour: number) {
    if (!d) return true;
    if (isToday(d) && slotHour <= now.getHours()) return true;
    return false;
  }

  function isDisabled(d: Date) {
    const day = d.getDay();
    if (day === 0 || day === 6) return true; // weekend
    if (d < today) return true; // past day
    // Today is bookable only while a future hourly slot still remains.
    if (isToday(d) && now.getHours() >= lastSlotHour) return true;
    return false;
  }

  function shiftMonth(delta: number) {
    setView((v) => {
      const nd = new Date(v.y, v.m + delta, 1);
      return { y: nd.getFullYear(), m: nd.getMonth() };
    });
  }

  const gcalUrl = useMemo(() => {
    if (!date || !time) return "#";
    const start = new Date(date.getFullYear(), date.getMonth(), date.getDate(), time.h, 0, 0);
    const end = new Date(start.getTime() + 60 * 60 * 1000);
    const fmt = (d: Date) =>
      `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
    const params = new URLSearchParams({
      action: "TEMPLATE",
      text: "A3 Logiware — Product Demo",
      details: "Demo of A3 Logiware (by Acube Innovation). Our team will join at the scheduled time.",
      dates: `${fmt(start)}/${fmt(end)}`,
      ctz: "Asia/Kolkata",
    });
    return `https://calendar.google.com/calendar/render?${params.toString()}`;
  }, [date, time]);

  if (!mounted) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Schedule a demo"
    >
      <div className="absolute inset-0 bg-ink/60 backdrop-blur-sm" onClick={onClose} />

      <div className="relative z-10 w-full max-w-md overflow-hidden rounded-xl2 bg-white shadow-card-hover">
        {/* header */}
        <div className="flex items-center justify-between bg-brand-gradient px-6 py-5 text-white">
          <div>
            <h2 className="text-lg font-bold">Schedule your demo</h2>
            <p className="text-sm text-white/85">Mon–Fri · 9:00 AM to 6:00 PM</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-lg p-1.5 hover:bg-white/15">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>

        <div className="p-6">
          {submitted ? (
            <Confirmation
              date={date!}
              time={time!}
              gcalUrl={gcalUrl}
              onReset={() => { setSubmitted(false); setDate(null); setTime(null); }}
              onClose={onClose}
            />
          ) : date && time ? (
            <DetailsForm
              date={date}
              time={time}
              onBack={() => setTime(null)}
              onSubmitted={() => setSubmitted(true)}
            />
          ) : (
            <>
              {/* calendar */}
              <div className="mb-4 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => shiftMonth(-1)}
                  disabled={atFirstAllowedMonth}
                  className="rounded-lg p-2 text-ink-soft transition-colors hover:bg-canvas disabled:opacity-30"
                  aria-label="Previous month"
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="M15 6l-6 6 6 6" /></svg>
                </button>
                <span className="text-sm font-bold text-ink">{MONTHS[view.m]} {view.y}</span>
                <button
                  type="button"
                  onClick={() => shiftMonth(1)}
                  className="rounded-lg p-2 text-ink-soft transition-colors hover:bg-canvas"
                  aria-label="Next month"
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="M9 6l6 6-6 6" /></svg>
                </button>
              </div>

              <div className="grid grid-cols-7 gap-1">
                {WEEKDAYS.map((d) => (
                  <div key={d} className="py-1 text-center text-[11px] font-semibold text-muted">{d}</div>
                ))}
                {cells.map((cell, i) => {
                  if (!cell) return <div key={`e${i}`} />;
                  const disabled = isDisabled(cell);
                  const selected = date && cell.getTime() === date.getTime();
                  return (
                    <button
                      key={cell.toISOString()}
                      type="button"
                      disabled={disabled}
                      onClick={() => { setDate(cell); setTime(null); }}
                      className={`flex h-9 items-center justify-center rounded-lg text-sm font-medium transition-colors ${
                        selected
                          ? "bg-brand-gradient text-white shadow-sm"
                          : disabled
                          ? "cursor-not-allowed text-ink/25"
                          : "text-ink-soft hover:bg-orange/10 hover:text-orange-dark"
                      }`}
                    >
                      {cell.getDate()}
                    </button>
                  );
                })}
              </div>

              {/* time slots */}
              <div className="mt-5">
                <p className="mb-2 text-sm font-semibold text-ink">
                  {date
                    ? `Select a time on ${WEEKDAYS[date.getDay()]}, ${MONTHS[date.getMonth()]} ${date.getDate()}`
                    : "Pick a working day above to see time slots"}
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {SLOTS.map((s) => {
                    const slotDisabled = isSlotDisabled(date, s.h);
                    return (
                      <button
                        key={s.h}
                        type="button"
                        disabled={slotDisabled}
                        onClick={() => setTime(s)}
                        title={slotDisabled && date ? "Past time — pick a later slot" : undefined}
                        className={`rounded-lg border py-2 text-sm font-medium transition-all ${
                          slotDisabled
                            ? "cursor-not-allowed border-ink/10 text-ink/30"
                            : time?.h === s.h
                            ? "border-orange bg-orange/10 text-orange-dark"
                            : "border-ink/15 text-ink-soft hover:border-orange/40 hover:bg-orange/5"
                        }`}
                      >
                        {s.label}
                      </button>
                    );
                  })}
                </div>
                {date && isToday(date) && (
                  <p className="mt-2 text-xs text-muted">Earliest slot today is the next hour (IST).</p>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}

function DetailsForm({
  date,
  time,
  onBack,
  onSubmitted,
}: {
  date: Date;
  time: { label: string; h: number };
  onBack: () => void;
  onSubmitted: () => void;
}) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState<string | null>(null);

  const preferredDate = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

  /** Static site: open the visitor's email client with the booking pre-filled.
   *  (WhatsApp is offered as the co-equal path on the confirmation screen.) */
  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!name.trim() || !phone.trim() || !companyName.trim()) {
      setError("Name, phone number and company name are required.");
      return;
    }
    setError(null);
    const subject = `Demo booking — A3 Logiware (${companyName})`;
    const body = [
      `Preferred slot: ${preferredDate} at ${time.label} (IST)`,
      `Name: ${name}`,
      `Company: ${companyName}`,
      `Phone: ${phone}`,
      email.trim() ? `Email: ${email.trim()}` : null,
      message.trim() ? `\n${message.trim()}` : null,
    ]
      .filter(Boolean)
      .join("\n");
    window.location.href = `mailto:${site.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    onSubmitted();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div className="flex items-center justify-between rounded-lg bg-canvas px-3 py-2 text-sm">
        <span className="font-medium text-ink-soft">
          {WEEKDAYS[date.getDay()]}, {MONTHS[date.getMonth()]} {date.getDate()} · {time.label}
        </span>
        <button type="button" onClick={onBack} className="text-xs font-semibold text-orange-dark hover:underline">
          Change
        </button>
      </div>

      {error && <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}

      <SField label="Full name" required value={name} onChange={setName} placeholder="Priya Menon" />
      <SField label="Phone number" required value={phone} onChange={setPhone} type="tel" placeholder="+91 98765 43210" />
      <SField label="Company name" required value={companyName} onChange={setCompanyName} placeholder="Malabar Freight Lines" />
      <SField label="Email (optional)" value={email} onChange={setEmail} type="email" placeholder="you@company.com" />
      <div>
        <label className="mb-1.5 block text-sm font-medium text-ink-soft">Anything else? (optional)</label>
        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          rows={2}
          className="w-full rounded-xl border border-ink/15 px-4 py-2.5 text-sm outline-none focus:border-orange focus:ring-2 focus:ring-orange/20"
        />
      </div>

      <button type="submit" className="btn-primary w-full py-3">
        Confirm demo booking
      </button>
      <p className="text-center text-xs text-muted">
        Confirming opens a pre-filled email to {site.email} — just hit send.
      </p>
    </form>
  );
}

function SField({
  label,
  value,
  onChange,
  required,
  type = "text",
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  required?: boolean;
  type?: string;
  placeholder?: string;
}) {
  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium text-ink-soft">
        {label}
        {required && <span className="text-orange"> *</span>}
      </label>
      <input
        type={type}
        required={required}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-xl border border-ink/15 px-4 py-2.5 text-sm outline-none focus:border-orange focus:ring-2 focus:ring-orange/20"
      />
    </div>
  );
}

function Confirmation({
  date,
  time,
  gcalUrl,
  onReset,
  onClose,
}: {
  date: Date;
  time: { label: string; h: number };
  gcalUrl: string;
  onReset: () => void;
  onClose: () => void;
}) {
  return (
    <div className="text-center">
      <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-brand-gradient text-white">
        <Icons.check className="h-7 w-7" />
      </span>
      <h3 className="mt-5 text-xl font-bold text-ink">Almost there — send the email to confirm</h3>
      <p className="mt-2 text-sm text-muted">
        {WEEKDAYS[date.getDay()]}, {MONTHS[date.getMonth()]} {date.getDate()}, {date.getFullYear()} at{" "}
        <span className="font-semibold text-ink">{time.label}</span> (IST)
      </p>
      <p className="mt-1 text-xs text-muted">
        Send the pre-filled email to lock the slot — or message us on{" "}
        <a
          href={`https://wa.me/${site.whatsapp}?text=${encodeURIComponent("Hi! I'd like to book a demo of A3 Logiware.")}`}
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold text-sky-dark hover:underline"
        >
          WhatsApp
        </a>
        .
      </p>

      <a
        href={gcalUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="btn-primary mt-6 w-full"
      >
        <Icons.calendar className="h-4 w-4" /> Add to Google Calendar
      </a>
      <div className="mt-3 flex gap-3">
        <button type="button" onClick={onReset} className="btn-secondary flex-1">Pick another time</button>
        <button type="button" onClick={onClose} className="btn-ghost flex-1">Done</button>
      </div>
    </div>
  );
}

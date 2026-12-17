import type { FeatureMedia, MockRow, MockVariant } from "@/lib/content";
import { Icons } from "./icons";
import { LogoMark } from "./Logo";

/**
 * Stylized product "screenshots" rendered from primitives — no image assets.
 * Replace any of these with a real screenshot by using an <img> in the page
 * (media.kind = "image") once you have product captures.
 */

const toneClasses: Record<NonNullable<MockRow["tone"]>, string> = {
  ok: "bg-emerald-100 text-emerald-700",
  warn: "bg-orange/15 text-orange-dark",
  info: "bg-sky/15 text-sky-dark",
};

function Chrome({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <div className="relative w-full rounded-xl2 border border-ink/5 bg-white p-4 shadow-card sm:p-5">
      <div className="mb-4 flex items-center gap-2">
        <span className="h-3 w-3 rounded-full bg-orange/70" />
        <span className="h-3 w-3 rounded-full bg-orange-light/70" />
        <span className="h-3 w-3 rounded-full bg-sky/70" />
        <div className="ml-3 flex items-center gap-1.5 text-xs font-semibold text-muted">
          <LogoMark className="h-4 w-4" /> {title ?? "A3 Logiware"}
        </div>
      </div>
      {children}
    </div>
  );
}

export function FeatureMock({ media }: { media: Extract<FeatureMedia, { kind: "mock" }> }) {
  return (
    <div className="relative mx-auto w-full max-w-lg">
      <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-sky/20 blur-2xl" />
      <div className="absolute -bottom-8 -left-8 h-28 w-28 rounded-full bg-orange/20 blur-2xl" />
      <div className="relative">
        <Variant variant={media.variant} title={media.title} rows={media.rows} />
      </div>
    </div>
  );
}

function Variant({
  variant,
  title,
  rows,
}: {
  variant: MockVariant;
  title?: string;
  rows?: MockRow[];
}) {
  switch (variant) {
    case "board":
      return <BoardMock title={title} />;
    case "calendar":
      return <CalendarMock title={title} />;
    case "list":
      return <ListMock title={title} rows={rows ?? []} />;
    case "pos":
      return <PosMock title={title} />;
    case "chart":
      return <ChartMock title={title} />;
    case "chat":
      return <ChatMock title={title} />;
    case "kpi":
      return <KpiMock title={title} />;
    case "phone":
      return <PhoneMock title={title} />;
  }
}

function BoardMock({ title }: { title?: string }) {
  const cols = [
    { name: "Booked", tone: "bg-emerald-100 text-emerald-700", items: ["BK-3391", "BK-3389", "BK-3387"] },
    { name: "In Transit", tone: "bg-sky/15 text-sky-dark", items: ["TS-114", "TS-116"] },
    { name: "Delivered", tone: "bg-orange/15 text-orange-dark", items: ["TS-108", "TS-102"] },
  ];
  return (
    <Chrome title={title}>
      <div className="grid grid-cols-3 gap-3">
        {cols.map((c) => (
          <div key={c.name} className="rounded-lg border border-ink/5 bg-canvas p-2.5">
            <div className={`mb-2 inline-block rounded px-2 py-0.5 text-[11px] font-semibold ${c.tone}`}>
              {c.name}
            </div>
            <div className="space-y-1.5">
              {c.items.map((r) => (
                <div key={r} className="rounded-md border border-ink/5 bg-white px-2 py-1.5 text-xs font-medium text-ink-soft shadow-sm">
                  {r}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </Chrome>
  );
}

function CalendarMock({ title }: { title?: string }) {
  const days = Array.from({ length: 28 }, (_, i) => i + 1);
  const booked = new Set([3, 4, 9, 10, 11, 16, 17, 22, 23, 24]);
  const selected = new Set([12, 13, 14]);
  return (
    <Chrome title={title}>
      <div className="mb-3 flex items-center justify-between text-xs font-semibold text-ink-soft">
        <span>June 2026</span>
        <span className="rounded-full bg-orange/10 px-2 py-0.5 text-orange-dark">Pickup · 12 pallets</span>
      </div>
      <div className="grid grid-cols-7 gap-1.5">
        {["S", "M", "T", "W", "T", "F", "S"].map((d, i) => (
          <div key={i} className="text-center text-[10px] font-semibold text-muted">{d}</div>
        ))}
        {days.map((d) => {
          const isSel = selected.has(d);
          const isBooked = booked.has(d);
          return (
            <div
              key={d}
              className={`flex h-7 items-center justify-center rounded-md text-[11px] font-medium ${
                isSel
                  ? "bg-brand-gradient text-white shadow-sm"
                  : isBooked
                  ? "bg-ink/5 text-muted line-through"
                  : "bg-white text-ink-soft ring-1 ring-ink/5"
              }`}
            >
              {d}
            </div>
          );
        })}
      </div>
      <button className="mt-4 w-full rounded-lg bg-brand-gradient py-2 text-xs font-semibold text-white">
        Confirm pickup slot · Bay 4
      </button>
    </Chrome>
  );
}

function ListMock({ title, rows }: { title?: string; rows: MockRow[] }) {
  return (
    <Chrome title={title}>
      <div className="space-y-2">
        {rows.map((r) => (
          <div key={r.label} className="flex items-center justify-between rounded-lg border border-ink/5 bg-white px-3 py-2.5">
            <span className="text-sm font-medium text-ink-soft">{r.label}</span>
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${toneClasses[r.tone ?? "info"]}`}>
              {r.meta}
            </span>
          </div>
        ))}
      </div>
    </Chrome>
  );
}

function PosMock({ title }: { title?: string }) {
  const items = [
    { n: "Freight · Kochi → Chennai", q: 12, p: "₹38,400" },
    { n: "Loading & handling", q: 1, p: "₹6,200" },
    { n: "E-way bill & documents", q: 1, p: "₹1,800" },
    { n: "Insurance surcharge", q: 1, p: "₹2,200" },
  ];
  return (
    <Chrome title={title}>
      <div className="space-y-2">
        {items.map((it) => (
          <div key={it.n} className="flex items-center justify-between text-sm">
            <span className="flex items-center gap-2 text-ink-soft">
              <span className="flex h-5 w-5 items-center justify-center rounded bg-sky/10 text-[11px] font-bold text-sky-dark">{it.q}</span>
              {it.n}
            </span>
            <span className="font-semibold text-ink">{it.p}</span>
          </div>
        ))}
      </div>
      <div className="mt-3 flex items-center justify-between border-t border-dashed border-ink/10 pt-3 text-sm font-bold text-ink">
        <span>Total</span><span>₹48,600</span>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button className="rounded-lg border border-ink/15 py-2 text-xs font-semibold text-ink-soft">Save draft</button>
        <button className="rounded-lg bg-brand-gradient py-2 text-xs font-semibold text-white">Raise invoice</button>
      </div>
    </Chrome>
  );
}

function ChartMock({ title }: { title?: string }) {
  const bars = [42, 58, 50, 72, 64, 88, 76, 94];
  return (
    <Chrome title={title}>
      <div className="grid grid-cols-3 gap-2">
        {[
          { k: "On-time", v: "96%", c: "text-orange-dark" },
          { k: "Shipments", v: "1,248", c: "text-sky-dark" },
          { k: "Fleet use", v: "82%", c: "text-ink" },
        ].map((m) => (
          <div key={m.k} className="rounded-lg border border-ink/5 p-2.5">
            <div className="text-[10px] font-medium text-muted">{m.k}</div>
            <div className={`mt-0.5 text-lg font-bold ${m.c}`}>{m.v}</div>
          </div>
        ))}
      </div>
      <div className="mt-3 rounded-lg border border-ink/5 p-4">
        <div className="mb-3 flex items-center justify-between text-xs font-semibold text-muted">
          <span>Shipment trend</span><span className="text-orange">▲ 18%</span>
        </div>
        <div className="flex h-28 items-end gap-2">
          {bars.map((h, i) => (
            <div key={i} className="flex-1 rounded-t bg-brand-gradient" style={{ height: `${h}%` }} />
          ))}
        </div>
      </div>
    </Chrome>
  );
}

function ChatMock({ title }: { title?: string }) {
  const msgs = [
    { from: "them", t: "Hi! Your shipment CNS-1024 is booked ✅" },
    { from: "them", t: "Pickup: 28 Jun, 10:00 AM · Kochi → Chennai" },
    { from: "me", t: "Great, can I get delivery before Friday?" },
    { from: "them", t: "Done — ETA updated to Thu, 4:30 PM 🚚" },
  ];
  return (
    <Chrome title={title}>
      <div className="space-y-2 rounded-lg bg-[#e5ded8] p-3">
        {msgs.map((m, i) => (
          <div key={i} className={`flex ${m.from === "me" ? "justify-end" : "justify-start"}`}>
            <span
              className={`max-w-[80%] rounded-2xl px-3 py-2 text-xs shadow-sm ${
                m.from === "me" ? "bg-[#dcf8c6] text-ink" : "bg-white text-ink-soft"
              }`}
            >
              {m.t}
            </span>
          </div>
        ))}
      </div>
    </Chrome>
  );
}

function KpiMock({ title }: { title?: string }) {
  const props = [
    { n: "Kochi Hub", occ: 88, rev: "₹4.2L" },
    { n: "Chennai Depot", occ: 74, rev: "₹3.1L" },
    { n: "Bengaluru Hub", occ: 91, rev: "₹5.0L" },
  ];
  return (
    <Chrome title={title}>
      <div className="space-y-2.5">
        {props.map((p) => (
          <div key={p.n} className="rounded-lg border border-ink/5 p-3">
            <div className="mb-1.5 flex items-center justify-between text-sm">
              <span className="font-semibold text-ink">{p.n}</span>
              <span className="font-bold text-orange-dark">{p.rev}</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-ink/5">
              <div className="h-full rounded-full bg-brand-gradient" style={{ width: `${p.occ}%` }} />
            </div>
            <div className="mt-1 text-[11px] text-muted">{p.occ}% capacity utilization</div>
          </div>
        ))}
      </div>
    </Chrome>
  );
}

function PhoneMock({ title }: { title?: string }) {
  return (
    <div className="mx-auto w-[220px] rounded-[2rem] border-[6px] border-ink bg-ink p-2 shadow-card">
      <div className="overflow-hidden rounded-[1.4rem] bg-white">
        <div className="bg-brand-gradient px-4 pb-5 pt-4 text-white">
          <div className="flex items-center gap-2 text-xs font-semibold opacity-90">
            <LogoMark className="h-4 w-4" /> {title ?? "Operator App"}
          </div>
          <div className="mt-3 text-2xl font-extrabold">₹12.3L</div>
          <div className="text-[11px] opacity-90">Revenue · this month ▲ 22%</div>
        </div>
        <div className="space-y-2 p-3">
          {[
            { k: "On-time delivery", v: "96%" },
            { k: "Trips today", v: "42" },
            { k: "In transit", v: "128" },
          ].map((r) => (
            <div key={r.k} className="flex items-center justify-between rounded-lg border border-ink/5 px-3 py-2 text-xs">
              <span className="text-muted">{r.k}</span>
              <span className="font-bold text-ink">{r.v}</span>
            </div>
          ))}
          <div className="rounded-lg bg-orange/10 px-3 py-2 text-[11px] font-semibold text-orange-dark">
            🔔 Customs hold · AWB 618-2249
          </div>
        </div>
      </div>
    </div>
  );
}

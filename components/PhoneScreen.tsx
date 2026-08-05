import type { AppRow, AppScreen } from "@/lib/content";
import { Icons } from "./icons";
import { LogoMark } from "./Logo";

const tones: Record<NonNullable<AppRow["tone"]>, string> = {
  ok: "bg-emerald-100 text-emerald-700",
  warn: "bg-orange/15 text-orange-dark",
  info: "bg-sky/15 text-sky-dark",
};

/** A stylized phone "screenshot" of the mobile app. */
export function PhoneScreen({ screen }: { screen: AppScreen }) {
  const isStat = screen.kind === "stat";
  return (
    <div className="relative mx-auto w-[248px]">
      <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-sky/20 blur-2xl" />
      <div className="absolute -bottom-8 -left-8 h-28 w-28 rounded-full bg-orange/20 blur-2xl" />
      <div className="relative rounded-[2.2rem] border-[7px] border-ink bg-ink p-1.5 shadow-card-hover">
        <div className="overflow-hidden rounded-[1.6rem] bg-canvas">
          {/* app header */}
          <div className="bg-brand-gradient px-4 pb-4 pt-4 text-white">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold opacity-90">
              <LogoMark className="h-3.5 w-3.5" /> A3 Logiware
            </div>
            <div className="mt-2 text-base font-bold">{screen.title}</div>
            {isStat && screen.value && (
              <>
                <div className="mt-1 text-2xl font-extrabold">{screen.value}</div>
                {screen.sub && <div className="text-[11px] opacity-90">{screen.sub}</div>}
              </>
            )}
            {!isStat && screen.sub && <div className="text-[11px] opacity-90">{screen.sub}</div>}
          </div>

          {/* body */}
          <div className="min-h-[300px] p-3">
            <Body screen={screen} />
          </div>
        </div>
      </div>
    </div>
  );
}

function Body({ screen }: { screen: AppScreen }) {
  switch (screen.kind) {
    case "booking":
      return (
        <div className="space-y-3">
          <div className="overflow-hidden rounded-xl border border-ink/5 bg-white">
            <div className="h-24 w-full bg-sky-gradient" />
            <div className="p-3">
              <div className="text-sm font-bold text-ink">{screen.value}</div>
              <div className="text-xs text-muted">{screen.sub}</div>
            </div>
          </div>
          <div className="flex items-center justify-between rounded-lg border border-ink/5 bg-white px-3 py-2 text-xs text-ink-soft">
            <span>Pickup · 28 Jun, 10 AM</span><span className="font-semibold">12 pallets</span>
          </div>
          <button className="w-full rounded-lg bg-brand-gradient py-2.5 text-xs font-semibold text-white">{screen.cta}</button>
        </div>
      );

    case "qr":
      return (
        <div className="space-y-3 text-center">
          <FakeQr />
          <button className="w-full rounded-lg bg-brand-gradient py-2.5 text-xs font-semibold text-white">{screen.cta}</button>
          <p className="text-[11px] text-muted">Scan at the gate — or capture signature and photo on delivery.</p>
        </div>
      );

    case "invoice":
      return (
        <div className="rounded-xl border border-ink/5 bg-white p-3">
          <div className="space-y-2">
            {screen.rows?.map((r) => (
              <div key={r.label} className="flex items-center justify-between text-xs">
                <span className="text-ink-soft">{r.label}</span>
                <span className="font-semibold text-ink">{r.meta}</span>
              </div>
            ))}
          </div>
          <div className="mt-3 flex items-center justify-between border-t border-dashed border-ink/10 pt-2 text-sm font-bold text-ink">
            <span>Total</span><span>{screen.total}</span>
          </div>
          <button className="mt-3 w-full rounded-lg bg-brand-gradient py-2.5 text-xs font-semibold text-white">{screen.cta}</button>
        </div>
      );

    case "stat":
      return (
        <div className="space-y-3">
          <div className="rounded-xl border border-ink/5 bg-white p-3">
            <div className="mb-2 text-[11px] font-semibold text-muted">This week</div>
            <div className="flex h-16 items-end gap-1.5">
              {[42, 58, 50, 72, 64, 88, 76].map((h, i) => (
                <div key={i} className="flex-1 rounded-t bg-brand-gradient" style={{ height: `${h}%` }} />
              ))}
            </div>
          </div>
          <div className="space-y-2">
            {screen.rows?.map((r) => (
              <Row key={r.label} r={r} />
            ))}
          </div>
        </div>
      );

    case "checklist":
      return (
        <div className="space-y-2">
          {screen.rows?.map((r) => (
            <div key={r.label} className="flex items-center gap-2.5 rounded-lg border border-ink/5 bg-white px-3 py-2.5 text-xs">
              <span className={`flex h-5 w-5 items-center justify-center rounded-md ${r.done ? "bg-brand-gradient text-white" : "border border-ink/20"}`}>
                {r.done && <Icons.check className="h-3.5 w-3.5" />}
              </span>
              <span className={`font-medium ${r.done ? "text-muted line-through" : "text-ink-soft"}`}>{r.label}</span>
            </div>
          ))}
        </div>
      );

    case "list":
    default:
      return (
        <div className="space-y-2">
          {screen.rows?.map((r) => (
            <Row key={r.label} r={r} />
          ))}
        </div>
      );
  }
}

function Row({ r }: { r: AppRow }) {
  return (
    <div className="flex items-center justify-between rounded-lg border border-ink/5 bg-white px-3 py-2.5 text-xs">
      <span className="font-medium text-ink-soft">{r.label}</span>
      {r.meta && <span className={`rounded-full px-2 py-0.5 font-semibold ${tones[r.tone ?? "info"]}`}>{r.meta}</span>}
    </div>
  );
}

function FakeQr() {
  // deterministic pseudo-QR pattern
  const cells = Array.from({ length: 121 }, (_, i) => {
    const x = i % 11;
    const y = Math.floor(i / 11);
    const corner = (x < 3 && y < 3) || (x > 7 && y < 3) || (x < 3 && y > 7);
    return corner || (x * 7 + y * 5 + x * y) % 3 === 0;
  });
  return (
    <div className="mx-auto grid w-32 grid-cols-11 gap-0.5 rounded-xl border border-ink/10 bg-white p-3">
      {cells.map((on, i) => (
        <span key={i} className={`aspect-square rounded-[1px] ${on ? "bg-ink" : "bg-transparent"}`} />
      ))}
    </div>
  );
}

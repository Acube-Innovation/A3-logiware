import Link from "next/link";

/**
 * Acube mountain/steps logo motif, recreated as inline SVG.
 * Swap this out for the official asset by dropping a file in /public and
 * replacing the <svg> with an <Image> when you have the brand file.
 */
export function LogoMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* top golden peak */}
      <path d="M48 6 L60 28 L38 32 Z" fill="#FBB040" />
      {/* upper blue step */}
      <path d="M30 38 L70 30 L66 44 L26 52 Z" fill="#29ABE2" />
      {/* lower blue step */}
      <path d="M28 56 L72 48 L68 62 L24 70 Z" fill="#29ABE2" />
      {/* left orange triangle */}
      <path d="M8 92 L34 44 L48 92 Z" fill="#F7941E" />
      {/* right amber slab */}
      <path d="M54 92 L78 56 L94 70 L94 92 Z" fill="#FBB040" />
    </svg>
  );
}

export function Logo({
  withWordmark = true,
  light = false,
  className = "",
}: {
  withWordmark?: boolean;
  light?: boolean;
  className?: string;
}) {
  return (
    <Link
      href="/"
      className={`group inline-flex items-center gap-2.5 ${className}`}
      aria-label="a3-logistics.ai home"
    >
      <LogoMark className="h-9 w-9 shrink-0 transition-transform duration-200 group-hover:scale-105" />
      {withWordmark && (
        <span className="flex flex-col leading-none">
          <span className={`text-lg font-extrabold tracking-tight ${light ? "text-white" : "text-ink"}`}>
            a3-logistics<span className={light ? "text-orange-light" : "text-orange"}>.ai</span>
          </span>
          <span className={`text-[10px] font-medium uppercase tracking-[0.18em] ${light ? "text-white/70" : "text-muted"}`}>
            A3 Logiware by Acube
          </span>
        </span>
      )}
    </Link>
  );
}

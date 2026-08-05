import type { SVGProps } from "react";

/**
 * Minimal stroke-icon set (no external icon dependency).
 * Each icon shares the same 24x24 viewBox and inherits color via currentColor.
 */

type IconProps = SVGProps<SVGSVGElement>;

function Base({ children, ...props }: IconProps & { children: React.ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {children}
    </svg>
  );
}

export const Icons = {
  truck: (p: IconProps) => (
    <Base {...p}>
      <path d="M2 6h12v11H2zM14 10h4l3 3v4h-7v-7Z" />
      <circle cx="6.5" cy="17.5" r="1.8" />
      <circle cx="17" cy="17.5" r="1.8" />
    </Base>
  ),
  ship: (p: IconProps) => (
    <Base {...p}>
      <path d="M4 15l-1.2-4.5L12 8l9.2 2.5L20 15M12 8V4M9 4h6" />
      <path d="M2 19c1.5 1.2 3 1.2 4.5 0s3-1.2 4.5 0 3 1.2 4.5 0 3-1.2 4.5 0" />
    </Base>
  ),
  plane: (p: IconProps) => (
    <Base {...p}>
      <path d="M10.5 13.5 3 11l1.5-1.5L11 10l5-5a1.8 1.8 0 0 1 2.5 2.5l-5 5 .5 6.5L12.5 20.5 10 14l-3.5 2L5 17.5" />
    </Base>
  ),
  train: (p: IconProps) => (
    <Base {...p}>
      <rect x="5" y="3" width="14" height="14" rx="3" />
      <path d="M5 11h14M9 17l-2 4M15 17l2 4M9.5 14h.01M14.5 14h.01" />
    </Base>
  ),
  warehouse: (p: IconProps) => (
    <Base {...p}>
      <path d="M3 21V9l9-5 9 5v12M7 21v-8h10v8M7 17h10" />
    </Base>
  ),
  container: (p: IconProps) => (
    <Base {...p}>
      <rect x="3" y="7" width="18" height="11" rx="1.5" />
      <path d="M7 7v11M11 7v11M15 7v11M19 7v11" opacity="0.6" />
      <path d="M3 7l2-3h14l2 3" />
    </Base>
  ),
  mapPin: (p: IconProps) => (
    <Base {...p}>
      <path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11Z" />
      <circle cx="12" cy="10" r="2.5" />
    </Base>
  ),
  route: (p: IconProps) => (
    <Base {...p}>
      <circle cx="6" cy="18" r="2.2" />
      <circle cx="18" cy="6" r="2.2" />
      <path d="M8.2 18H15a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h6.8" />
    </Base>
  ),
  scan: (p: IconProps) => (
    <Base {...p}>
      <path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3" />
      <path d="M8 12h8" />
    </Base>
  ),
  returns: (p: IconProps) => (
    <Base {...p}>
      <path d="M9 14 4 9l5-5" />
      <path d="M4 9h11a5 5 0 0 1 0 10h-4" />
    </Base>
  ),
  globe: (p: IconProps) => (
    <Base {...p}>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3c2.5 2.5 2.5 15 0 18M12 3c-2.5 2.5-2.5 15 0 18" />
    </Base>
  ),
  sync: (p: IconProps) => (
    <Base {...p}>
      <path d="M4 9a8 8 0 0 1 13-3l3 3M20 15a8 8 0 0 1-13 3l-3-3" />
      <path d="M17 3v6h-6M7 21v-6h6" />
    </Base>
  ),
  sparkles: (p: IconProps) => (
    <Base {...p}>
      <path d="M12 3l1.8 4.2L18 9l-4.2 1.8L12 15l-1.8-4.2L6 9l4.2-1.8L12 3ZM5 16l.9 2.1L8 19l-2.1.9L5 22l-.9-2.1L2 19l2.1-.9L5 16Z" />
    </Base>
  ),
  chat: (p: IconProps) => (
    <Base {...p}>
      <path d="M21 12a8 8 0 0 1-11.5 7.2L4 21l1.8-5.5A8 8 0 1 1 21 12Z" />
      <path d="M8 11h8M8 14h5" />
    </Base>
  ),
  users: (p: IconProps) => (
    <Base {...p}>
      <circle cx="9" cy="8" r="3" />
      <path d="M3 20a6 6 0 0 1 12 0M16 5a3 3 0 0 1 0 6M21 20a6 6 0 0 0-4-5.6" />
    </Base>
  ),
  box: (p: IconProps) => (
    <Base {...p}>
      <path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3ZM4 7.5l8 4.5 8-4.5M12 21v-9" />
    </Base>
  ),
  building: (p: IconProps) => (
    <Base {...p}>
      <path d="M4 21V5l8-2v18M12 21V9l8 2v10M4 21h16M8 7v0M8 11v0M8 15v0M16 14v0M16 18v0" />
    </Base>
  ),
  chart: (p: IconProps) => (
    <Base {...p}>
      <path d="M4 4v16h16M8 16v-4M12 16V8M16 16v-6" />
    </Base>
  ),
  phone: (p: IconProps) => (
    <Base {...p}>
      <rect x="7" y="2" width="10" height="20" rx="2.5" />
      <path d="M11 18h2" />
    </Base>
  ),
  shield: (p: IconProps) => (
    <Base {...p}>
      <path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6l7-3Z" />
      <path d="M9 12l2 2 4-4" />
    </Base>
  ),
  bolt: (p: IconProps) => (
    <Base {...p}>
      <path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z" />
    </Base>
  ),
  calendar: (p: IconProps) => (
    <Base {...p}>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M3 9h18M8 3v4M16 3v4" />
    </Base>
  ),
  check: (p: IconProps) => (
    <Base {...p}>
      <path d="M5 12l5 5L20 7" />
    </Base>
  ),
  star: (p: IconProps) => (
    <Base {...p}>
      <path d="M12 3l2.6 5.5 6 .9-4.3 4.2 1 6-5.3-2.8L6.7 19.6l1-6L3.4 9.4l6-.9L12 3Z" />
    </Base>
  ),
  key: (p: IconProps) => (
    <Base {...p}>
      <circle cx="8" cy="8" r="4" />
      <path d="M11 11l9 9M17 17l2-2M14 14l2-2" />
    </Base>
  ),
  tag: (p: IconProps) => (
    <Base {...p}>
      <path d="M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9-9-9Z" />
      <circle cx="7.5" cy="7.5" r="1.5" />
    </Base>
  ),
  cart: (p: IconProps) => (
    <Base {...p}>
      <path d="M3 4h2l2.4 12.2a1 1 0 0 0 1 .8h8.7a1 1 0 0 0 1-.8L21 8H6" />
      <circle cx="9" cy="20" r="1.4" />
      <circle cx="18" cy="20" r="1.4" />
    </Base>
  ),
  card: (p: IconProps) => (
    <Base {...p}>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="M3 10h18M7 15h4" />
    </Base>
  ),
  clock: (p: IconProps) => (
    <Base {...p}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3.5 2" />
    </Base>
  ),
  book: (p: IconProps) => (
    <Base {...p}>
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5v14ZM4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5" />
      <path d="M9 7h7" />
    </Base>
  ),
} as const;

export type IconName = keyof typeof Icons;

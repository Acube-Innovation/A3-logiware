# a3-logistics.ai — A3 Logiware marketing site

Marketing website for **A3 Logiware**, the logistics ERP platform by
[Acube Innovation Pvt Ltd](https://acubeinnovations.com), built on ERPNext.

Fully **static** Next.js 14 site — no database, no API routes, no admin.
The contact and demo forms open a pre-filled email (`info@acube.co`) or a
WhatsApp chat; nothing is stored server-side.

## Develop

```bash
npm install
npm run dev        # http://localhost:3000
```

## Build & deploy

```bash
npm run build      # emits the static site into ./out
```

Deploy `out/` to any static host, or serve with nginx:

```nginx
root /var/www/a3-logistics/out;
location / { try_files $uri $uri/ =404; }
```

> `next/font` downloads Plus Jakarta Sans at build time — the build machine
> needs internet access.

## Editing content

All marketing copy lives in **`lib/content.ts`** — site info, nav, hero,
features (12 detail pages), services (5 pages), portals, ERPNext modules,
integrations, pricing packages, engagement models, mobile apps (3 pages) and
footer links. Components are dumb renderers; edit the data, not the JSX.

- WhatsApp number: `site.whatsapp` in `lib/content.ts`
- Legal copy: inline in `app/legal/[slug]/page.tsx`

## Swapping in real photography

The site ships with brand-gradient SVG placeholders in `public/images/`.
To use real photos, drop JPGs over these slots and update the paths in
`lib/content.ts` (hero images, `segments[].image`) and
`components/HeroSlider.tsx`:

| Slot | Suggested subject |
|---|---|
| `hero-1` | container yard / port cranes |
| `hero-2` | highway fleet at dusk |
| `hero-3` | warehouse interior |
| `hero-4` | air cargo loading |
| `seg-road-freight` | truck on highway |
| `seg-warehousing` | racking / forklift |
| `seg-packing-relocation` | packing crew / crates |
| `seg-air-sea-shipping` | container ship |
| `seg-customs-3pl` | port gate / documents |

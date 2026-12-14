# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview
Peculiar Pastries - Next.js website for a licensed NY cannabis cookie brand. Educational/informational site (no sales on-site). Products sold at licensed dispensaries only.

## Brand
- Name: **Peculiar Pastries** (not "Uncle Paulie's")
- Tagline: "Bakes Life Better"

## Commands (pnpm)
```bash
pnpm dev                          # Start dev server
pnpm build                        # Production build
pnpm start                        # Start production server
pnpm lint                         # Run ESLint
pnpm import-stores <file.csv>     # Import store CSV into CMS (see Store Import)
```

## Tech Stack
- Next.js 16 (App Router), React 19
- TypeScript (`allowImportingTsExtensions` on, so `lib/` can run under Node's native TS for scripts)
- CSS Modules (no Tailwind - keep it lean)
- No animation libraries - CSS + one small client component (`components/Motion.tsx`)
- Vercel Blob as CMS storage (`@vercel/blob`), local files when `CMS_STORAGE=local`
- Package manager: **pnpm**

## Brand Colors
- `#7C2F1F` - Wordmark brown (primary)
- `#F2C7DA` - Pink background
- `#EEEABD` - Butter/cream accent
- `#FFFFFF` - White
- `#000000` - Black text

## Brand Fonts
- Wordmark: Custom (use logo PNG images)
- Headings: Eames Century Modern Bold (available in /public/fonts/)
- Body: Eames Century Modern Medium or system sans-serif fallback
- Font files: Bold, Medium, Thin variants in /public/fonts/

## Design Principles
- "Bubbly" aesthetic: soft edges, rounded corners, scalloped "frosting" section edges
- Subtle animations only - smooth, elegant tweens
- Fast loading - minimize packages
- Mobile-first, responsive
- 21+ age gate required on entry
- Respect `prefers-reduced-motion` (all motion is disabled there)

## Key Legal Requirements
Site-wide footer (`components/Footer.tsx`) must keep, as static (never animated) text:
1. Bright yellow (`#FFFF00`) box, black Arial text:
   "For use only by persons 21 years of age and older. Keep out of reach of children and pets. If someone accidentally consumes cannabis, contact the Poison Center. Consume responsibly. / There may be health risks associated with consumption of this product."
2. Directly below: "Peculiar Pastries products are manufactured and distributed by High Moon Food Group LLC. New York State Adult-Use Cannabis Processor License OCM-PROC-24-000193" and the NYS HOPEline line (1-877-846-7369, text HOPENY to 467369, clickable link to oasas.ny.gov/hopeline).
3. Disclaimer: educational purposes only, no cannabis sold on-site, purchase at a licensed NYS dispensary.
- Age verification (21+) popup on first visit (localStorage, 6hr expiry)

## CMS
- Hidden admin login: `Ctrl+Shift+A` (password = `CMS_ADMIN_PASSWORD`, JWT session cookie)
- Inline editing of page copy/images, products, COAs, store list (`components/cms/`)
- Content lives in storage under `content/*.json` (e.g. `content/stores.json`); defaults in `lib/products.ts`, `lib/content.ts`
- Storage abstraction: `lib/cms/storage.ts`; data getters: `lib/cms/data.ts`
- Env vars: see `.env.example` (`BLOB_READ_WRITE_TOKEN`, `CMS_STORAGE`, `CMS_ADMIN_PASSWORD`, `JWT_SECRET`, SMTP_*, `CONTACT_TO_EMAIL`, `GEOAPIFY_API`)

## Store Import
- Shared logic in `lib/cms/stores.ts` (used by the admin CSV upload API and the CLI)
- CLI: `pnpm import-stores <file.csv> [--dry-run] [--replace] [--no-thumbs]`
  - Writes to **live** Vercel Blob (reads `.env.local`) unless `CMS_STORAGE=local`
  - Backs up the current list to `.cms-backups/` first, archives the CSV to `uploads/csv/`
  - Default = merge (keeps stores not in the CSV); `--replace` makes the CSV the full list
  - Matches on License #, else street + ZIP; matched stores keep id, map thumb, and fields the CSV leaves blank
  - Fills blank/"unknown" cities via Geoapify geocode (NYC → borough), then generates missing map thumbnails
- CSV formats accepted:
  - Split: `Dispensary Name, Street Address, City, State, ZIP, phone, Website, License #, Google Maps Link`
  - Combined: `Store Name, Store Address ("street, city, ST zip"; multiple addresses = one per line), Website Address`

## Motion / UI System
- `components/Motion.tsx` (mounted in `app/layout.tsx`):
  - Eased wheel scrolling on fine pointers (touch stays native; skips nested scroll areas and zoom)
  - Scroll reveal: auto-tags `h1, h2, h3, p, li, article, form, [data-reveal-block]` inside `<main>` that start below the fold; bounce in with stagger. Add `data-reveal-block` to opt a block (e.g. an image wrapper) in.
  - Sprinkle burst on clicking links/buttons
- `app/template.tsx`: page-enter animation on every navigation
- `globals.css`: `.scallop-b` / `.scallop-t` frosting edges (inherit the element's background), selection/focus colors, reduced-motion overrides
- Home hero intro (`components/HeroCookie.tsx` + `Hero.module.css`): textured SVG chocolate chip cookie (feTurbulence/lighting filter) covers the logo, then 4 rapid chomps (animated SVG mask, 0.9/1.1/1.3/1.5s; the 4th covers everything) eat it completely. Each chomp's `animationstart` spawns crumbs on a fixed canvas: they fall and pile on the viewport floor; the first scroll/resize knocks them off-screen and the canvas removes itself. Paused while the age gate (`[data-age-gate]`) is open. `BITES` timings in `HeroCookie.tsx` must match the `cookieLife` keyframes.
- Store thumbnails use native `loading="lazy"`; `next/image` is lazy by default

## Content Sources (in /resources)
- Product copy: `PP_ Product Page draft.pdf`
- Founder story: `PP_About_founder.pdf`
- Brand about: `PP_Brand_About.pdf`
- .EDU content: `PP_EDU.FULL.pdf`
- Layout reference: `pp_website layout .pdf`

## Deferred Items
- `BAG DESIGN PDF'S/` - packaging assets for later use
- Merch store integration (external Wix link for now; nav link commented out)
- Social links (Instagram/Facebook hrefs are placeholders in Footer)

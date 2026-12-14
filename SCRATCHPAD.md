# Project Scratchpad

## Current Phase: Live site + CMS. Compliance + UI/UX polish round done (Dec 2026)

---

## Pages Built

### Homepage (/)
- [x] Age gate popup (21+, localStorage, 6hr expiry)
- [x] Hero: cookie intro (textured SVG cookie over logo, 4 rapid chomps eat it, crumbs pile on viewport floor, scroll knocks them away), tagline, dual CTAs
- [x] Intro section (#intro) with image carousel
- [x] Contact section (#contact) with form (SMTP)

### Products (/products)
- [x] Intro blurb, list/grid toggle, serving filter
- [x] Product cards with photo carousels (/public/yum)
- [x] "Why THC + Full-Spectrum CBD?" section

### Stores (/stores)
- [x] Store list from CMS (`content/stores.json`), city filter, Google Maps links
- [x] Geoapify map thumbnails (lazy-loaded)
- [x] 77 stores live (Dec 2026 import from Peculiar_Pastries_Store_Directory.csv)

### About (/about), .EDU (/edu), COAs (/coas)
- [x] Founder + brand story (founder image via CMS)
- [x] Full Edibles 101 content, dosage chart, FAQ
- [x] COA list managed via CMS (PDF uploads)

### Site-wide
- [x] Sticky nav, shrinks on scroll, active-page pill, hamburger on mobile
- [x] Footer compliance block (yellow warning box, High Moon / OCM license, HOPEline, dispensary notice)
- [x] CMS: hidden admin (Ctrl+Shift+A), inline editing, Vercel Blob storage
- [x] Motion: eased wheel scroll, scroll reveal, page-enter transition, sprinkle click bursts, scalloped edges

---

## TODOs (Need from User)
- [ ] Instagram URL (Footer placeholder `#`)
- [ ] Facebook URL (Footer placeholder `#`)
- [ ] Merch store URL (Wix) - nav link commented out
- [ ] Review CSV-sourced store names (e.g. 807 Manhattan Ave now "CULTURE HOUSE (GMJT LLC) Greenpoint BK" with flynnstoned website)

## Deferred / Later
- [ ] Bag design assets (`BAG DESIGN PDF'S/`)
- [ ] QR code linking strategy

---

## Decisions Made
- Brand name: Peculiar Pastries (removed "Uncle Paulie's")
- CTA copy: "Treat Yourself" + "Explore the Batch"
- Fonts: Eames Century Modern (Bold, Medium, Thin); compliance warning box uses Arial (required)
- Age gate: localStorage, 6hr expiry
- Compliance disclosures live in the site-wide footer (covers homepage + product pages)
- Store import: merge by default; match on License #, else street + ZIP; never blank out existing fields
- NYC geocoded cities use the borough (Queens, Brooklyn, Bronx) instead of "New York"
- Motion: no libraries; everything off under prefers-reduced-motion
- Package manager: pnpm

---

## File Tree
```
/peculiar_pastries
├── CLAUDE.md / README.md / SCRATCHPAD.md
├── package.json, pnpm-lock.yaml, pnpm-workspace.yaml
├── /app
│   ├── layout.tsx (Nav, AgeGate, Footer, Motion, CMS)
│   ├── template.tsx (page-enter transition)
│   ├── page.tsx + page.module.css, globals.css
│   ├── /products /stores /about /edu /coas (page.tsx + page.module.css)
│   └── /api (auth, cms/content, cms/stores, cms/stores/dedupe, cms/coas,
│             upload/image, upload/pdf, map-thumb, cms-file, contact)
├── /components
│   ├── Motion.tsx, HeroCookie.tsx, Hero, Nav, Footer, AgeGate
│   ├── ImageCarousel, ContactForm, ProductCard, StoreList, COAList
│   ├── AboutContent, EduContent, HomeContent
│   └── /cms (AdminBar, CMSProvider, Editable*, ProductEditor, COAManager, StoreManager)
├── /lib
│   ├── products.ts, content.ts, carousel.ts, auth.ts
│   └── /cms (storage.ts, data.ts, stores.ts, hooks.ts, types.ts)
├── /scripts
│   └── import-stores.mts (pnpm import-stores)
├── /public (fonts, images, yum, carousel, founder.jpg)
├── /fonts (source font files)
└── /resources (source PDFs - not deployed)
```

---

## Commands
```bash
pnpm dev                       # Dev server at localhost:3000
pnpm build                     # Production build
pnpm start                     # Production server
pnpm lint                      # ESLint
pnpm import-stores <csv> [--dry-run] [--replace] [--no-thumbs]
```

# Peculiar Pastries

Next.js website for a licensed New York cannabis cookie brand.

## Quick Start
```bash
pnpm install
cp .env.example .env.local   # fill in values
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000)

## Scripts
```bash
pnpm dev            # Dev server
pnpm build          # Production build
pnpm start          # Serve production build
pnpm lint           # ESLint
pnpm import-stores <file.csv> [--dry-run] [--replace] [--no-thumbs]
```

### Store import CLI
Imports a dispensary CSV straight into the CMS store list (live Vercel Blob unless `CMS_STORAGE=local`).
- Always try `--dry-run` first: prints `+` added / `~` changed stores, writes nothing
- Backs up the current list to `.cms-backups/` before writing
- Merges by default (License #, else street + ZIP); `--replace` drops stores not in the CSV
- Fills missing cities and generates map thumbnails via Geoapify (`--no-thumbs` to skip)

## CMS
- Admin login: press `Ctrl+Shift+A` on any page
- Edit copy/images inline, manage products, COAs and stores (CSV upload, dedupe, map thumbs)
- Storage: Vercel Blob (`BLOB_READ_WRITE_TOKEN`) or local `.cms-data/` with `CMS_STORAGE=local`

## Structure
```
/app              # Pages, layout, template (page transitions), API routes
  /api            # auth, cms (content, stores, coas), uploads, map-thumb, contact
/components       # UI components (Motion, HeroCookie, Nav, Footer, ...)
  /cms            # Admin/editing components
/lib
  /cms            # storage, data getters, stores (import/merge/geocode), types
/scripts          # CLI tools (import-stores.mts)
/public
  /fonts          # Eames Century Modern
  /images         # Logos, brand assets
  /yum            # Product photography
  /carousel       # Home carousel images
/resources        # Source PDFs/assets (not deployed)
```

## Notes
- No e-commerce - informational/educational only
- Products purchased at licensed NY dispensaries
- Compliance disclosures live in the site-wide footer - see CLAUDE.md
- See CLAUDE.md for brand, legal and motion guidelines

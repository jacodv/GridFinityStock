# GridFinity Stock Manager — Design Plan

A local-first, mobile-friendly web app to manage the contents of GridFinity boxes across cabinets and drawers. Deployed as a static SPA on Netlify, with QR codes for fast physical lookup and barcode scanning for parts.

---

## 1. Decisions captured

| Area | Choice |
|---|---|
| Users / auth | Single user, **no auth** (private use). App reachable at a Netlify URL; consider Netlify password-protect or an unlisted URL. |
| Storage model | **Local-first** — IndexedDB (Dexie.js) is the source of truth. Optional cloud sync layer for cross-device (phone ↔ desktop). |
| UI fidelity | List/table-driven (no visual drawer editor in v1). Locations are textual: Cabinet → Drawer → Grid position. |
| Mobile | Mobile-first responsive (Tailwind), installable PWA. |
| QR codes | Generate per box, print sheet, scan opens that box. |
| Barcode | Camera-based scanner to look up / add parts. |

---

## 2. Architecture

```
┌──────────────────────────── Netlify (static hosting) ────────────────────────────┐
│                                                                                  │
│   React SPA (Vite + TypeScript + Tailwind)        ←── PWA service worker         │
│        │                                                                         │
│        ├── Dexie.js  ──►  IndexedDB  (source of truth, works fully offline)      │
│        │                                                                         │
│        └── Sync adapter (optional, pluggable)                                    │
│                  │                                                               │
└──────────────────┼───────────────────────────────────────────────────────────────┘
                   │
                   ▼
        Supabase Postgres (free tier)        ← phase 5, optional
        - one project, one schema
        - "device key" UUID stored in localStorage namespaces rows
        - RLS policy: row.device_id = request.headers.x-device-id
```

Why this shape:
- **Local-first** = instant UI, full offline workshop use, no backend costs to start.
- **Pluggable sync** = ship v1 with no backend at all (export/import JSON), add Supabase later when you want phone↔desktop parity.
- **Static SPA** = trivial Netlify deploy, no server to maintain.

---

## 3. Tech stack

**Frontend**
- Vite + React 18 + TypeScript
- Tailwind CSS + Headless UI (or shadcn-style components)
- React Router
- TanStack Query (only if/when sync lands — can skip for v1)
- Zod for schema validation

**Local storage**
- **Dexie.js** — clean TypeScript IndexedDB wrapper, schema versioning built in, hooks for React
- (Alt: RxDB if you want first-class replication, but heavier)

**QR & barcode**
- `qrcode.react` — generate QR codes (print sheet)
- `@zxing/browser` or `html5-qrcode` — camera-based QR + 1D/2D barcode scanning (works on iOS Safari and Android Chrome)

**Sync (phase 5, optional)**
- `@supabase/supabase-js` — anon key + device-UUID for namespacing
- Simple "last-write-wins per row, by `updated_at`" reconciliation
- (Alt: Dexie Cloud — turnkey but paid; PowerSync — overkill for one user)

**Tooling**
- ESLint + Prettier
- Vitest for unit tests
- Playwright for one happy-path e2e (search → box → contents)

---

## 4. Data model

Stored in Dexie (and mirrored 1:1 in Postgres if you add sync). All rows carry `id` (uuid), `created_at`, `updated_at`.

```ts
// cabinets — physical cabinets in your space
Cabinet {
  id, name, description?, location?,            // "Garage shelf 3"
  created_at, updated_at
}

// drawers — drawers within a cabinet
Drawer {
  id, cabinet_id,
  name,                                          // "Drawer 2"
  position_in_cabinet?: number,                  // ordering hint
  inner_width_mm?, inner_depth_mm?,              // optional, for sanity-checking layouts
  created_at, updated_at
}

// boxes — individual GridFinity bins
Box {
  id, drawer_id,
  label,                                         // human name, e.g. "Resistors 1k"
  width_mm, depth_mm, height_mm,                 // raw mm — flexible
  width_u?, depth_u?, height_u?,                 // optional 42mm-unit cache
  grid_position?: string,                        // "B3" or "row,col"
  qr_token: string,                              // short uuid printed on the box
  notes?,
  created_at, updated_at
}

// parts — the things you stock (a part can live in multiple boxes)
Part {
  id,
  name,                                          // "Resistor 10kΩ 1/4W"
  manufacturer?, mpn?,                           // manufacturer part number
  barcode?,                                      // EAN/UPC/Code128 if scanned
  category?, tags?: string[],
  datasheet_url?, image_blob_id?,
  created_at, updated_at
}

// box_contents — junction: a quantity of a part lives in a box
BoxContent {
  id,
  box_id, part_id,
  quantity: number,
  unit?: string,                                 // "pcs", "g", "m"
  notes?,
  last_counted_at,                               // <-- the "last updated" you mentioned
  created_at, updated_at
}
```

Indexes (Dexie):
- `boxes.drawer_id`, `boxes.qr_token`
- `parts.barcode`, `parts.name` (lower-case), `parts.tags` (multi-entry)
- `box_contents.part_id`, `box_contents.box_id`, compound `[part_id+box_id]`

---

## 5. Core user flows

**A. Add a box**
1. Pick cabinet → drawer
2. Enter label, dimensions (mm or U), grid position
3. App mints `qr_token`, saves row
4. Print QR (single or batch — see flow E)

**B. Add stock to a box**
1. Open box (via search, browse, or QR scan)
2. "Add part" → search existing parts OR scan barcode → if no match, create new part
3. Enter quantity → save → `last_counted_at = now`

**C. Search for a part** ⭐ (your headline flow)
1. Top search bar, debounced, matches on `name`, `mpn`, `barcode`, `tags`
2. Result row shows part + count of boxes containing it
3. Click result → list of boxes containing the part, each row shows: box label, location (Cabinet › Drawer › Position), quantity, `last_counted_at`
4. Click a box → full box contents, sorted by part name; each line shows quantity + last counted

**D. Scan a QR code**
1. Floating "Scan" button
2. Camera opens → ZXing decodes → match `qr_token` → navigate to box detail

**E. Print QR sheet**
1. "Print QRs" view — select boxes, generate Avery-style label sheet (CSS print)
2. Each label: QR + box label + location

**F. Backup/restore**
1. Export everything to a single JSON file (download)
2. Import from JSON (merges by id, last-write-wins by `updated_at`)
3. Optional auto-export-to-IndexedDB-snapshot every N days

---

## 6. UI structure (routes)

```
/                       Dashboard: search bar + recent boxes + quick stats
/search?q=...           Part search results
/parts/:id              Part detail: where stocked, history
/cabinets               List + add
/cabinets/:id           Cabinet → list of drawers
/drawers/:id            Drawer → list of boxes (table)
/boxes/:id              Box detail: contents + edit + QR
/box/qr/:token          Resolves QR → redirects to /boxes/:id
/scan                   Camera scanner (QR or barcode mode)
/print                  Build & print QR sheet
/settings               Backup, restore, sync config (later)
```

Mobile considerations:
- Persistent bottom nav: Search · Scan · Browse · Settings
- Big tap targets, sticky search bar, optimistic writes
- Camera permissions only requested on `/scan` entry

---

## 7. Build phases

**Phase 1 — Skeleton & data layer (1–2 evenings)**
- Vite + React + TS + Tailwind scaffolding
- Dexie schema + version 1 migration
- Repository layer (CRUD per entity), Zod schemas
- Vitest for repository

**Phase 2 — CRUD UI (2–3 evenings)**
- Cabinet/Drawer/Box/Part CRUD screens
- Box detail with `BoxContent` add/edit/delete
- Tailwind responsive layout, bottom nav

**Phase 3 — Search + part-centric view (1–2 evenings)**
- Indexed search (Dexie compound queries)
- Part detail showing all boxes + quantities + last counted
- Empty / no-result states

**Phase 4 — QR (1 evening)**
- `qr_token` generation
- Per-box QR display + single print
- Print sheet view (CSS `@page`, print-only styles)
- `/scan` route with ZXing for QR mode

**Phase 5 — Barcode scan for parts (1 evening)**
- ZXing 1D barcode mode in `/scan`
- Lookup `parts.barcode`, fallback to "create new part" prefilled
- Optional: lookup against an external API (e.g. Octopart, EAN-search) — needs a tiny Netlify Function to hide an API key

**Phase 6 — PWA + polish (1 evening)**
- Vite PWA plugin, manifest, icons
- Offline-first service worker (cache shell, runtime cache for images)
- Install prompt
- Backup/restore JSON

**Phase 7 — Optional sync (1–2 evenings, only if needed)**
- Supabase project, mirror schema, RLS by `device_id`
- Sync adapter: dirty queue per table, push on connect, pull on focus
- Conflict policy: last-write-wins by `updated_at`

Total to MVP (phases 1–4): ~5–7 focused evenings.

---

## 8. Netlify deployment

- Repo: this folder, GitHub remote
- Build command: `npm run build`
- Publish dir: `dist`
- Node version pinned via `.nvmrc`
- `_redirects`: `/* /index.html 200` (SPA fallback)
- Environment variables (only when sync lands): `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`
- HTTPS is mandatory for camera APIs — Netlify gives that for free
- Optional: turn on Netlify password protection until you're happy

---

## 9. Open questions / things I'd flag

1. **Part images** — store as Blob in IndexedDB, or skip in v1? (IndexedDB Blobs are fine, ~MBs each are OK.)
2. **Multi-device use** — if you'll regularly use both phone *and* desktop, sync (phase 7) becomes meaningful. If phone is primary, v1 might not need it.
3. **Categorisation** — flat tags vs hierarchical categories for parts? I'd start with tags and see how it feels.
4. **Bulk import** — do you have an existing inventory (spreadsheet) to import? If yes, a CSV importer in phase 1 saves a lot of typing.
5. **Stock thresholds / "low stock" alerts** — worth adding to `BoxContent` later (`min_quantity`)?

---

## 10. Suggested next step

Either:
- **(a)** I scaffold the Vite + React + TS + Tailwind + Dexie skeleton in this repo so you can `npm run dev` immediately, **or**
- **(b)** We refine the data model / phase plan further first (e.g. decide on images, sync, bulk import) before any code lands.

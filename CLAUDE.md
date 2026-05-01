# CLAUDE.md — Project context for AI coding agents

This file is read automatically by [Claude Code](https://docs.claude.com/en/docs/claude-code) on session start, and is also a good first read for any other AI assistant working on this repo. Its job is to brief you on what this project is, how it's structured, and the conventions to follow — so you don't have to re-discover them every session.

If you change something architectural, please update this file in the same commit.

---

## What this project is

A local-first, mobile-friendly inventory app for [GridFinity](https://gridfinity.xyz/) boxes. Manages cabinets → drawers → boxes → parts → box-contents. Designed for a single user on a private deployment (typically Netlify), with no backend in v1.

**Headline flow** (do not break this): a user types a part name in the search bar → sees parts that match with a "in N boxes" badge → taps a part → sees the boxes containing it with location, quantity, and "last counted" timestamp → taps a box → sees its full contents.

---

## Stack

| Layer    | Choice                          | Notes                                                 |
| -------- | ------------------------------- | ----------------------------------------------------- |
| Build    | Vite 8                          | TypeScript, React 19, ESM-only                        |
| UI       | React 19 + Tailwind CSS 3       | Component classes in `src/index.css` (`btn`, `card`, `input`, `pill`, `label`) |
| Routing  | React Router 7                  | `BrowserRouter`, `<Outlet>` layout                    |
| Data     | Dexie.js 4 over IndexedDB       | Source of truth — no remote backend in v1             |
| IDs      | `uuid` v4                       | Generated client-side                                 |

Production bundle target: ~110 KB gzipped. Don't add heavyweight UI libraries (Material UI, Ant Design, etc.) without a strong reason.

---

## Commands

```bash
npm run dev       # http://localhost:5173, HMR
npm run build     # tsc -b && vite build  (must pass before commit)
npm run preview   # http://localhost:4173, serves dist/
npm run lint      # ESLint
```

**Always run `npm run build` before declaring a task done** — `tsc -b` catches type errors that the dev server hides.

---

## Architecture decisions worth remembering

1. **Local-first, no backend.** Dexie/IndexedDB is the source of truth. There is no API, no auth, no accounts. Data export/import is a JSON file.
2. **Dimensions in mm.** Boxes store `width_mm` / `depth_mm` / `height_mm` as numbers. Display uses `formatDimensions` from `src/lib/format.ts` to show U units (42 mm each) when sizes are clean multiples, otherwise raw mm.
3. **Junction table for stock.** `box_contents` rows link a `part_id` and a `box_id` with quantity, unit, and `last_counted_at`. A part can live in many boxes; a box can hold many parts.
4. **Cascading deletes are explicit.** `repos.deleteCabinet` deletes its drawers; `deleteDrawer` deletes its boxes; `deleteBox` deletes its `box_contents`. Done in Dexie transactions — see `src/db/repos.ts`.
5. **Dexie multi-table transactions need array form.** Use `db.transaction('rw', [t1, t2, ...], async () => {...})`. The positional overload is capped at three tables.
6. **Schema versioning.** When you change indexes or add tables, bump `db.version(N).stores(...)` in `src/db/db.ts` — never modify v1 in place. Provide an `upgrade` callback if you need data migration.
7. **Responsive nav.** `src/components/Layout.tsx` shows top nav at Tailwind `sm` (≥640 px), bottom nav below. The body has `pb-24 sm:pb-6` so content isn't hidden by the mobile bar.
8. **No Browser-storage in artifacts.** If you ever produce a Cowork artifact, you can use IndexedDB but **not** `localStorage` or `sessionStorage` — those are not supported there.

---

## File map

| Path                              | Responsibility                                                                  |
| --------------------------------- | ------------------------------------------------------------------------------- |
| `src/main.tsx`                    | React root, wraps `<App>` in `<BrowserRouter>`                                   |
| `src/App.tsx`                     | All routes, single `<Layout>` wrapper                                            |
| `src/components/Layout.tsx`       | Header brand, desktop nav, mobile bottom nav                                     |
| `src/db/schema.ts`                | TypeScript types: `Cabinet`, `Drawer`, `Box`, `Part`, `BoxContent` + `GRIDFINITY_UNIT_MM` |
| `src/db/db.ts`                    | Dexie database class with indexes                                                |
| `src/db/repos.ts`                 | All CRUD + queries — entry point for any data work                              |
| `src/db/seed.ts`                  | `seedSampleData()` — workshop bench with screws, resistors, caps                |
| `src/lib/format.ts`               | `formatDimensions`, `formatRelative`, `formatDate`                              |
| `src/index.css`                   | Tailwind + reusable classes (`btn-primary`, `card`, `input`, `pill`)            |
| `src/pages/Search.tsx`            | `/` — debounced part search with empty-state seed CTA                           |
| `src/pages/Cabinets.tsx`          | `/cabinets` — list + add cabinet                                                |
| `src/pages/CabinetDetail.tsx`     | `/cabinets/:id` — drawers in a cabinet                                          |
| `src/pages/DrawerDetail.tsx`      | `/drawers/:id` — boxes in a drawer + add-box form (U or mm)                     |
| `src/pages/BoxDetail.tsx`         | `/boxes/:id` — contents, add part, +/− quick adjust, last-counted               |
| `src/pages/Parts.tsx`             | `/parts` — parts catalogue + add                                                |
| `src/pages/PartDetail.tsx`        | `/parts/:id` — boxes containing this part with quantity + last counted          |
| `src/pages/Settings.tsx`          | `/settings` — seed, JSON export/import, wipe                                    |

---

## Conventions

- **TypeScript everywhere.** No `any` unless you can justify it in a comment.
- **Functions over classes** for React components and helpers.
- **Tailwind utilities** for one-off styling; **component classes** in `src/index.css` for repeated patterns. Don't introduce a CSS-in-JS library.
- **Comments are sparse.** Comment the *why*, never the *what*. Don't add docstrings to obvious functions.
- **No emojis in source code** unless they're already part of the UX (the nav icons are).
- **Mobile-first.** Default styles target phones; use `sm:` / `md:` for desktop overrides.
- **Cascading writes go through `repos.ts`.** Don't call `db.boxes.delete(id)` directly from a page — call `repo.deleteBox` so the cascade is enforced.

---

## How to add a feature (recipe)

Take "QR code on each box" as the example.

1. **Schema:** `box.qr_token` already exists (8-char random). Nothing to add.
2. **Dependency:** `npm install qrcode.react` (it's tiny, no need to ask).
3. **UI:** add a `<QRCode value={box.qr_token} size={128} />` to the box-summary card in `src/pages/BoxDetail.tsx`. Add a "Print" button that calls `window.print()`.
4. **Print styles:** add a `@media print` block in `src/index.css` that hides nav and prints just the QR + label.
5. **Build:** `npm run build` passes? Good. **Run:** `npm run dev`, walk through the flow.
6. **Commit:** one branch, one commit, descriptive message.
7. **Update CLAUDE.md** if you introduced a new convention or library worth knowing.

For a bigger feature (e.g. camera scanning), follow phases laid out in [PLAN.md](PLAN.md) — it has flows and library choices already worked out.

---

## Things to avoid

- **Don't add a backend** without explicit ask. The "no accounts, no monthly bill" property is a feature.
- **Don't introduce localStorage** — use Dexie/IndexedDB. The artifact preview can't use localStorage at all.
- **Don't `npm install` arbitrarily large libs.** Anything over ~50 KB gzipped should be discussed first.
- **Don't bypass `repos.ts`** with raw `db.foo.put` calls in components — it skips cascade logic and update timestamps.
- **Don't skip `npm run build`** before committing — type errors are silent in dev.

---

## Roadmap (open work, in rough order)

1. **QR codes per box + printable label sheet** (`qrcode.react`, CSS `@page`).
2. **`/scan` route** with `@zxing/browser` for QR (find a box) and 1-D barcode (find/create a part).
3. **PWA** — Vite PWA plugin, manifest, offline shell, install prompt.
4. **Stock thresholds** — add `min_quantity` to `BoxContent`, low-stock view.
5. **Bulk CSV import** for parts.
6. **Optional Supabase sync** — only if multi-device parity is needed (see PLAN §7).

When you finish one, tick it off here in the same commit.

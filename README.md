# GridFinity Stock

A local-first, mobile-friendly web app to manage the contents of [GridFinity](https://gridfinity.xyz/) boxes across cabinets and drawers. Everything lives in your browser's IndexedDB — no backend, no accounts, no monthly bill. Use it on a phone in the workshop or on your desktop while planning.

> **New to this project?** There's a step-by-step PDF guide at [`docs/Getting-Started.pdf`](docs/Getting-Started.pdf) covering everything from installing prerequisites to running the app and working with an AI coding agent.

---

## Quick start

```bash
git clone https://github.com/jacodv/GridFinityStock.git
cd GridFinityStock
npm install
npm run dev
```

Then open <http://localhost:5173>. On the empty home page, click **Seed sample data** to populate a small workshop cabinet so you can poke around.

---

## Prerequisites

You need three things on your machine:

| Tool   | Minimum version | How to install                                                                                                                       |
| ------ | --------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Node.js| 20.x or newer   | macOS: `brew install node` · Windows/Linux: <https://nodejs.org>                                                                     |
| npm    | bundled with Node | comes with Node — no separate install                                                                                              |
| Git    | any recent      | macOS: `brew install git` · Windows: <https://git-scm.com> · Linux: `sudo apt install git`                                           |

Verify with:

```bash
node --version   # should print v20.x or higher
npm --version
git --version
```

---

## Available scripts

| Command           | What it does                                                          |
| ----------------- | --------------------------------------------------------------------- |
| `npm run dev`     | Start the dev server with hot reload at <http://localhost:5173>       |
| `npm run build`   | Type-check (tsc) + production build to `dist/`                        |
| `npm run preview` | Serve the production build at <http://localhost:4173>                 |
| `npm run lint`    | Run ESLint over the codebase                                          |

---

## Project layout

```
GridFinityStock/
├── README.md              # this file
├── CLAUDE.md              # project context for AI coding agents
├── PLAN.md                # original design plan (architecture, phases)
├── LICENSE
├── package.json
├── vite.config.ts
├── tailwind.config.js
├── docs/
│   └── Getting-Started.pdf
├── public/
│   └── _redirects         # SPA fallback for Netlify
└── src/
    ├── main.tsx           # React bootstrap
    ├── App.tsx            # route table
    ├── index.css          # Tailwind + component classes
    ├── components/
    │   └── Layout.tsx     # responsive header + mobile bottom nav
    ├── db/
    │   ├── schema.ts      # domain types (Cabinet, Drawer, Box, Part, BoxContent)
    │   ├── db.ts          # Dexie database + indexes
    │   ├── repos.ts       # all CRUD + query functions
    │   └── seed.ts        # sample data seeder
    ├── lib/
    │   └── format.ts      # mm ↔ U conversion, relative time
    └── pages/
        ├── Search.tsx     # /         part search → boxes containing it
        ├── Cabinets.tsx   # /cabinets browse cabinets
        ├── CabinetDetail.tsx
        ├── DrawerDetail.tsx
        ├── BoxDetail.tsx
        ├── Parts.tsx      # /parts    parts catalogue
        ├── PartDetail.tsx
        └── Settings.tsx   # seed / export / import / wipe
```

---

## Tech stack

- **React 19 + Vite + TypeScript** — fast dev loop, tiny production bundle (~110 KB gzipped)
- **Tailwind CSS** — mobile-first styling
- **Dexie.js** over IndexedDB — local-first source of truth, full offline support
- **React Router 7** — SPA routing

---

## Status

### What works today (v1)

- Full CRUD for cabinets → drawers → boxes → parts → box contents
- Box dimensions in either GridFinity U units (1U = 42 mm) or raw mm
- Part-centric search (name / MPN / barcode / tags) → list of boxes containing it
- Per-box contents view with quantity, unit, and "last counted" timestamp
- One-click sample data seed for first-run
- JSON export / import for backup or transfer between devices
- Responsive layout: top nav on desktop, bottom nav on phone

### Coming next

1. **QR codes** — printable QR per box + a label-sheet view for batch printing.
2. **Camera scanning** — open a box by scanning its QR code, look up parts by barcode (uses `@zxing/browser`).
3. **PWA** — installable on phone home screen, fully offline.
4. **Optional sync** — bring data across devices via a small Supabase project (only if you want phone ↔ desktop parity).

See **[PLAN.md](PLAN.md)** for the full phased design with detailed flows.

---

## Working with an AI coding agent

This repo is set up to be friendly to AI assistants. The key file is **[CLAUDE.md](CLAUDE.md)** at the project root — it briefs an agent on the architecture, conventions, and where things live, so you don't have to re-explain context every session.

Three options:

| Tool                                                              | Best for                                                                |
| ----------------------------------------------------------------- | ----------------------------------------------------------------------- |
| **[Claude Code](https://docs.claude.com/en/docs/claude-code)**    | Terminal-first agent. Reads `CLAUDE.md` automatically. Best for power users.   |
| **[Cursor](https://cursor.com)**                                  | A VS Code-based editor with Claude built in. Friendliest for IDE users. |
| **[Cowork mode](https://www.anthropic.com)**                      | Claude desktop app with file access. Good for non-developers.           |

The PDF guide walks through getting started with each.

A simple working pattern once you're set up:

```
1. Pull latest:        git pull
2. Make a branch:      git checkout -b add-qr-codes
3. Brief the agent:    "Add a QR code to BoxDetail.tsx using qrcode.react.
                        Show it under the box dimensions, 128x128 px, with
                        a 'Print' button that opens the browser print dialog."
4. Review the diff:    git diff
5. Run / test:         npm run dev
6. Commit & push:      git add -A && git commit -m "Add QR code to box detail"
                       git push -u origin add-qr-codes
7. Open a PR on GitHub
```

---

## Troubleshooting

**"Port 5173 already in use"** — another Vite is running. Kill it with `pkill -f vite` or just use a different port: `npm run dev -- --port 5174`.

**Blank page or hydration warnings** — wipe IndexedDB: open DevTools → Application → IndexedDB → `gridfinity_stock` → Delete database. Reload, click Seed.

**"Module not found" after pulling** — your dependencies are out of date. Run `npm install` again.

**Build fails with "Operation not permitted"** — only relevant if you cloned this from the original Cowork sandbox snapshot. Run `rm -rf node_modules package-lock.json && npm install`.

**Camera doesn't work in the (future) scan view** — camera APIs require HTTPS or `localhost`. Vite dev server uses `localhost` so this works locally; on a deployed site, make sure HTTPS is on (Netlify provides it free).

---

## Deploying

Tested target is **Netlify**:

| Setting       | Value                                |
| ------------- | ------------------------------------ |
| Build command | `npm run build`                      |
| Publish dir   | `dist`                               |
| Node version  | 20 (set in `.nvmrc` if needed)       |

The `public/_redirects` file (`/* /index.html 200`) handles SPA routing fallback. HTTPS is automatic on Netlify and is required once camera scanning is enabled.

---

## License

MIT — see [LICENSE](LICENSE).

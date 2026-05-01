# One-time push to GitHub

The sandbox couldn't initialise git cleanly because of macOS mount restrictions — but on your Mac you have full permissions, so this is straightforward. **Run these from a Terminal on your Mac**, not from here.

## 1. Open Terminal in the project

```bash
cd /Users/infoslips/git/Github/GridFinityStock
```

## 2. Clean up sandbox leftovers

```bash
# stale agent-build artifacts
rm -rf .git node_modules
rm -f .test-write-*

# verify the file tree is what you expect
ls -la
```

## 3. Create the GitHub repo (if not done already)

The README assumes the empty repo lives at:

> https://github.com/jacodv/GridFinityStock

If you haven't created it yet, do so on github.com (no README, no .gitignore, no licence — keep it empty).

## 4. Initialise, commit, and push

```bash
# fresh git repo
git init -b main
git config user.email "jacodv@gmail.com"
git config user.name  "Jaco van der Merwe"

# stage everything (gitignore handles node_modules / dist)
git add -A

# first commit
git commit -m "Initial commit: GridFinity Stock v0.1.0

- React 19 + Vite + TypeScript + Tailwind + Dexie.js (IndexedDB)
- Local-first inventory: cabinets > drawers > boxes > parts > box_contents
- Part-centric search with last-counted timestamps
- Responsive layout (top nav desktop, bottom nav mobile)
- JSON export/import; sample-data seed
- Docs: README.md, CLAUDE.md, PLAN.md, docs/Getting-Started.pdf
- Netlify deploy config (public/_redirects)"

# point at GitHub and push
git remote add origin https://github.com/jacodv/GridFinityStock.git
git push -u origin main
```

If you set up SSH for GitHub, swap the remote URL for:

```bash
git remote add origin git@github.com:jacodv/GridFinityStock.git
```

## 5. Verify

After push, refresh https://github.com/jacodv/GridFinityStock — you should see the README rendered, the docs/Getting-Started.pdf in the file tree, and 41 files committed.

## 6. Run the app on your Mac

```bash
npm install
npm run dev    # http://localhost:5173
```

## 7. (Optional) Delete this file

It's only useful for the one-time push — once the repo is on GitHub you can remove it:

```bash
rm PUSH-INSTRUCTIONS.md
git add -A && git commit -m "Remove one-time push instructions" && git push
```

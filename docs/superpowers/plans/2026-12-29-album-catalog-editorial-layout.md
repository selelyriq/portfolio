# Album Catalog Editorial Layout — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the uniform cropped grid on `/projects` with a natural-ratio, portrait-dominant masonry whose few landscape covers are woven in as wide accents, plus a desktop "spotlight" hover.

**Architecture:** Keep `ProjectsCatalog` as the server component; it orders albums (pure helper) and renders a new client `AlbumMasonry`. The masonry is a CSS Grid whose per-tile row span is computed in JS from each tile's width × its known aspect ratio (never from measured height — that collapses). All hover/spotlight behavior is pure CSS, guarded to hover-capable pointers.

**Tech Stack:** Next 16 (App Router), React 19, TypeScript, CSS Modules, `next/image`. No test framework in this repo — verification is `npx tsc --noEmit`, `npm run build`, `npm run lint`, and a browser visual check; the two pure helpers are sanity-checked with throwaway `node -e` (no framework added).

**Spec:** `docs/superpowers/specs/2026-12-29-album-catalog-editorial-layout-design.md`

## Global Constraints

- Next `16.2.9`, React `19.2.4`, CSS Modules; images served from `/images/...` via `getImageUrl(src)` → `"/images/" + encodeURIComponent-per-segment`.
- Lint is strict: no `Math.random` in render; no synchronous `setState` in effect bodies (use refs / derived values); media-query reads via `useSyncExternalStore` (`usePrefersReducedMotion` already exists). Do not introduce new lint problems beyond the known baseline of 7 (all pre-existing, untouched files).
- Repo guidance is wary of **animating `filter`**; blur is the first effect to drop under perf pressure. Spotlight hover must be guarded by `@media (hover: hover)`.
- Cover = `project.images[0]`. "Wide" (landscape accent) = cover with `width > height * 1.15`.
- Column counts: 3 (desktop) / 2 (≤1024px) / 1 (≤620px). Gutter ≈ 22px (16px at 1 col).
- Dark theme tokens as used today: `--bg-primary #0a0a0a`, `--text-primary #fff`, `--text-secondary rgba(255,255,255,.5)`.

## Review Focus

- **FOUC / hydration collapse** — before the JS span pass runs, tiles must already have correct height from an inline `aspect-ratio`, never flash collapsed to ~1px. (Task 2)
- **Resize / breakpoint change** — the span pass must recompute when the grid width or column count changes, so masonry re-packs on rotate/resize. (Task 2)
- **Touch devices** — the spotlight (dim/blur/lift) must never fire or stick where there is no hover; a tap must navigate to the album. (Task 2)
- **Missing cover** — an album whose `images[0]` is absent must not crash; render nothing-or-placeholder for the image but keep the page intact. (Task 2)
- **Degenerate weave inputs** — `orderAlbumsForLayout` with zero landscapes, or all landscapes, must return every album exactly once, no duplicates or drops. (Task 1)

---

### Task 1: Pure layout helpers

**Files:**
- Create: `src/components/Projects/albumLayout.ts`
- (No repo test framework — verified via throwaway `node -e`.)

**Interfaces:**
- Consumes: `Project` from `@/types` (`{ images: {width:number;height:number}[] }`).
- Produces:
  - `isWideCover(project: Project): boolean` — cover exists and `w > h * 1.15`.
  - `orderAlbumsForLayout(projects: Project[]): Project[]` — returns a new array containing every input project exactly once, with wide-cover projects placed at evenly spaced target indices `round(k * N / (W + 1))` for `k = 1..W` (W = number of wide covers, N = total), the rest kept in their original relative order; stable and deterministic.
  - `computeRowSpan(colWidth: number, ratio: number, gap: number, rowUnit?: number): number` — `ratio = width/height`; returns `Math.max(1, Math.round((colWidth / ratio + gap) / ((rowUnit ?? 1) + gap)))`.

- [ ] **Step 1: Write the sanity check** (`/private/tmp/claude-501/s/788331268565/scratchpad/check-albumLayout.mjs`): import the three functions and assert, logging PASS/FAIL per case:
  - `orderAlbumsForLayout` on the real 28-album set returns length 28, no duplicate `id`, and the wide covers land at the expected even indices (`6,11,17,22`), none at index 27.
  - Degenerate: `[]` → `[]`; a list with **0** wide covers returns the same order; a list where **all** are wide returns all, length preserved.
  - `computeRowSpan(400, 0.667, 22)` and `computeRowSpan(822, 1.5, 22)` return the integers the formula gives (compute expected by hand in the check).
  - `isWideCover` true for a 2400×1600 cover, false for 1600×2400 and for a project with `images: []`.

- [ ] **Step 2: Run it to verify it fails** — `node <scratchpad>/check-albumLayout.mjs`; expected: fails to import / FAIL (module not yet written).

- [ ] **Step 3: Implement `isWideCover`, `orderAlbumsForLayout`, `computeRowSpan` in `src/components/Projects/albumLayout.ts`.** Weave: compute target index set, walk `0..N-1`, emit next wide at a target index else next remaining non-wide; append any leftovers so counts always balance.

- [ ] **Step 4: Run the check to verify it passes** — `node <scratchpad>/check-albumLayout.mjs`; expected: all PASS. Then `npx tsc --noEmit`; expected: clean.

- [ ] **Step 5: Commit**

```bash
git add src/components/Projects/albumLayout.ts
git commit -m "feat(albums): pure layout helpers — weave order + row-span"
```

---

### Task 2: AlbumMasonry component + CSS, wired into ProjectsCatalog

**Files:**
- Create: `src/components/Projects/AlbumMasonry.tsx` (`'use client'`)
- Modify: `src/components/Projects/ProjectsCatalog.tsx` (replace the inline grid with `<AlbumMasonry projects={orderAlbumsForLayout(projects)} />`; keep the header)
- Rewrite: `src/components/Projects/projectsCatalog.module.css` (grid/card/thumb/caption/hover/responsive; this supersedes the §1b frosted-glass `.meta`)

**Interfaces:**
- Consumes: `orderAlbumsForLayout`, `isWideCover`, `computeRowSpan` from `./albumLayout`; `getImageUrl`; `next/image`, `next/link`; CSS module classes.
- Produces: `export default function AlbumMasonry({ projects }: { projects: Project[] })`.

**Component behavior (builder writes idiomatic React):**
- Each album → a `<Link href={/album/${id}}>` card. Card carries inline `style={{ aspectRatio: w/h }}` and `data-ratio={w/h}` from its cover, so it has correct height **before** the JS pass (FOUC guard). Wide covers (`isWideCover`) get the `wide` class (2-col span; 1 col on mobile).
- Image via `next/image` with `fill`, `object-fit: cover`, a `sizes` hint (≈ `33vw` desktop, `100vw` mobile; wider for `.wide`). Guard missing cover (`images[0]` absent) — skip the `<Image>`, keep the card.
- Caption: bottom gradient scrim + album title only.
- Layout pass in `useEffect`: a `relayout()` that, for every card, reads `getBoundingClientRect().width` (stable; column-driven) and sets `card.style.gridRowEnd = "span " + computeRowSpan(width, ratio, rowGap)`. Run on mount and from a `ResizeObserver` on the grid; use refs, not state-in-effect. After the first pass add a `packed` class to the grid (switches `grid-auto-rows` to the 1px masonry mode); before it, grid uses natural top-aligned rows so nothing collapses.

**CSS contract (rewrite `projectsCatalog.module.css`):**
- `.grid`: `display:grid; grid-template-columns:repeat(var(--cols,3),1fr); gap:22px; align-items:start;` `.grid.packed { grid-auto-rows:1px; grid-auto-flow:row dense; }`
- `.card`: `position:relative; border-radius:12px; overflow:hidden; transition:transform .4s cubic-bezier(.4,0,.2,1), box-shadow .4s ease, filter .45s ease;` `.card.wide { grid-column:span 2; }`
- image fills: `position:absolute; inset:0; width:100%; height:100%; object-fit:cover`.
- `.meta`: absolute bottom, `linear-gradient(to top, rgba(10,10,10,.72), rgba(10,10,10,.5) 45%, transparent)`, padding; `.title` 600 weight, subtle `text-shadow`.
- Spotlight, inside `@media (hover:hover)`: `.card:hover { transform:translateY(-5px); z-index:2; filter:contrast(1.07) brightness(1.06) saturate(1.05); box-shadow:0 20px 40px -12px rgba(0,0,0,.65); }` and `.grid:hover .card:not(:hover) { filter:brightness(.5) saturate(.92) blur(2px); }`
- Responsive: `--cols:2` at ≤1024px, `--cols:1` + `gap:16px` + `.card.wide{grid-column:span 1}` at ≤620px.
- `@media (prefers-reduced-motion: reduce)`: drop the translate/transition (keep brightness/dim instant).

- [ ] **Step 1: Build the component + CSS + wire-up** per the behavior and CSS contract above.
- [ ] **Step 2: Type-check** — `npx tsc --noEmit`; expected: clean.
- [ ] **Step 3: Lint** — `npm run lint`; expected: no new problems beyond the baseline 7.
- [ ] **Step 4: Production build** — `npm run build`; expected: green.
- [ ] **Step 5: Visual check** at `http://localhost:3000/projects` (hard-refresh, Cmd+Shift+R). Confirm each Review-Focus item: (a) no collapsed/1px flash on load; (b) resize the window across the 1024/620 breakpoints — masonry re-packs, no overlap; (c) hover spotlight works on desktop; (d) covers uncropped, wides spread (not clustered at bottom); (e) captions readable over light covers.
- [ ] **Step 6: Commit**

```bash
git add src/components/Projects/AlbumMasonry.tsx src/components/Projects/ProjectsCatalog.tsx src/components/Projects/projectsCatalog.module.css
git commit -m "feat(albums): editorial masonry catalog with spotlight hover"
```

---

### Task 3: Remove the throwaway mockup (housekeeping, no commit)

**Files:**
- Delete: `public/albums-mockup.html` (untracked — created during the spike, never committed, so deleting it is not a git change and needs no commit).

- [ ] **Step 1: Delete the file** — `rm public/albums-mockup.html`.
- [ ] **Step 2: Confirm it is gone, untracked, and unreferenced** — `ls public/albums-mockup.html` (expect: no such file); `git status --porcelain public/albums-mockup.html` (expect: empty — it was never tracked); `grep -rn "albums-mockup" src public` (expect: no matches).

---

## Notes carried from the spec (not re-decided here)
- Covers remain `images[0]`; hand-picked covers and the `/album/[id]` detail redesign are out of scope.
- Cards are title-only (data has no description/year).
- The 40 deleted `public/images/landing*` files and the stray root `.mov` are never staged (existing house rule).

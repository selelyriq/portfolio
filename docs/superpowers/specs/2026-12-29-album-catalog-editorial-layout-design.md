# Album catalog — editorial masonry layout

_Design doc · 2026-12-29 · scope: the `/projects` ("Albums") catalog page only._

## Intent & why
The current Albums page (`ProjectsCatalog.tsx`) forces every cover into a uniform
3:2 landscape box with `object-fit: cover`. 24 of 28 covers are portrait, so almost
every cover is cropped top/bottom and the page reads flat and "basic." The owner
wants an immersive-but-curated, art-gallery / editorial feel that respects the
viewer's time — validated via a throwaway spike that the owner approved in full.

## Goals
- Covers shown at their **natural aspect ratio** (no forced crop).
- A **masonry** layout mixing portrait, landscape, and near-square tiles.
- The 4 landscape covers act as **wide accents** woven evenly through the scroll.
- A **spotlight hover**: hovered album lifts slightly; others dim (and slightly blur).
- Stays consistent with the dark site theme and the existing nav/header language.

## Non-goals
- The album **detail** page (`/album/[id]`, `AlbumView.tsx`) — left for a later pass.
- Hand-picking per-album cover images (still `images[0]`) — possible future step.
- Adding descriptions/years (the data has neither; cards remain title-only).

## Anti-goals (would make this a failure even if it "works")
- A dense, uniform "Pinterest wall" with no curation or breathing room.
- Jank: dropped frames on hover, or layout that reflows/jumps as images load.
- Captions that wash the photo grey or become unreadable over light images.

## Constraints
- Next 16 / Turbopack, CSS Modules, `next/image`, local images under
  `/images/albums/...` via `getImageUrl`.
- Repo ESLint is strict: no `Math.random` in render, no synchronous `setState` in
  effect bodies (prefer derived values / refs), media-query reads via
  `useSyncExternalStore` (`usePrefersReducedMotion` exists).
- Repo guidance is wary of **animating `filter`** (perf). Blur especially.
- `ProjectsCatalog` is currently a server component.

## Approaches considered (how to build the masonry)
1. **CSS Grid + JS row-span pass (CHOSEN).** Grid with `grid-auto-rows: 1px` and
   `grid-auto-flow: dense`; each tile's row span is computed from its **width ×
   known aspect ratio** (not its rendered height — measuring height creates a
   collapse feedback loop, learned in the spike). Landscapes get `grid-column: span 2`.
   Needs a client component + a ResizeObserver relayout.
   - _Pro:_ preserves wide-landscape accents + true packing. _Con:_ a little JS.
2. **Pure CSS multi-column (`columns`).** Zero JS, very robust.
   - _Rejected:_ cannot span landscapes across columns — drops the accent feature
     the owner specifically liked; column fill order reads oddly.
3. **Native CSS grid masonry (`grid-template-rows: masonry`).**
   - _Rejected:_ not production-safe across browsers as of 2026.

## The design (decided)
**Layout**
- Grid: 3 columns desktop, 2 at ≤1024px, 1 at ≤620px. Gutter ~22px (16px on 1-col).
- `grid-auto-rows: 1px`, `grid-auto-flow: row dense`; row span from
  `width / ratio` + gap math, recomputed on resize (ResizeObserver) and on mount.
- Tiles: `border-radius: 12px`, `overflow: hidden`; image fills the ratio-matched
  box (`object-fit: cover` over a box cut to the cover's own ratio ⇒ effectively
  uncropped). `next/image` with `fill` + a `sizes` hint.
- Landscapes (`w > h·1.15`) span 2 columns (1 on mobile).

**Ordering** — Display order weaves the 4 landscapes to even positions
(≈ k·N/(W+1)) through the otherwise-preserved order, so wides punctuate rather than
cluster. Deterministic; no randomness. (Supersedes raw data/alphabetical order on
this page.)

**Caption** — Bottom gradient scrim (`linear-gradient` dark→transparent) with the
album title (600 weight, subtle text-shadow). This **replaces** the frosted-glass
caption bar from the earlier uncommitted §1b work on this branch.

**Spotlight hover (hover-capable pointers only)**
- Hovered tile: `transform: translateY(-5px)`, `filter: contrast(1.07)
  brightness(1.06) saturate(1.05)`, raised `z-index`, soft shadow.
- Siblings while grid is hovered: `filter: brightness(.5) saturate(.92) blur(2px)`.
- Guard with `@media (hover: hover)` so touch devices never trigger it; consider
  shortening/omitting transitions under `prefers-reduced-motion`.

## Productionization notes (left to the builder, within this design)
- Split a **client** masonry component (`'use client'`) for the ResizeObserver;
  keep data fetching in the server component if practical.
- Prefer applying hover `filter` to the **image layer**, with a short transition,
  to limit compositor cost; verify smoothness, and be ready to drop the sibling
  **blur** (keep dim) if it isn't buttery on mobile Safari. Blur is the first thing
  to cut under perf pressure.
- Keep `usePrefersReducedMotion` semantics consistent with the rest of the site.
- Verify: `npx tsc --noEmit`, `npm run build`, `npm run lint` (no new problems
  beyond the known 7 pre-existing).

## Open decisions for the owner (do not build until resolved)
1. **Caption:** replace §1b frosted-glass bar with the gradient scrim? (recommend yes)
2. **Order:** weave landscapes for visual balance, overriding alphabetical? (recommend yes)
3. **Scope:** catalog page only this pass; detail page later? (recommend yes)

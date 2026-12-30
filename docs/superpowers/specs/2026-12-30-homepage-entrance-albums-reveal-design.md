# Design — Homepage entrance: the albums reveal

_Date: 2026-12-30 · Branch context: `spike-intro` · Status: approved direction, ready to plan_

Validated with a throwaway spike (`public/entrance-2.html`, served on
`localhost:3000` — **do not commit**). Strategic context lives in Claude memory
(`portfolio-design-philosophy`, `album-experience-direction`) and `HANDOFF.md`.

---

## 1. Intent / the why

With the gallery/"Archive" being removed (see `HANDOFF.md` §2), the homepage ends
at `Landing → Reel → (nothing)` and the Albums are reachable only by a nav link.
That is a dead-end: nothing *guides the viewer into the work*.

This change makes the homepage one continuous journey that ends on the
photography. As the viewer scrolls past the reel, **the album catalog reveals
itself** — softly, the same gesture the landing uses after its opening cutscene —
and a click on any cover takes them into that album. The entrance should feel
calm and digestible, not a grand "assembly"; the reveal is a *texture*, not an
event. It rhymes with the site's opening instead of inventing a new vocabulary.

**Why now:** the catalog masonry is already shipped (at `/projects`); the gallery
is already slated for removal. The entrance is the connective tissue that was
explicitly left undesigned.

---

## 2. Goals / non-goals / anti-goals

**Goals**
- Homepage reads as one arc: `Landing → Reel → Albums`, ending on the albums.
- The catalog (the shipped masonry) lives on the homepage; no separate catalog page.
- Albums reveal on scroll-in with a soft, opacity-only fade that echoes the landing.
- The reveal order is loose/scattered, not a strict top-to-bottom march.
- The catalog reads calmer and more digestible than today (narrower, more breathing room).

**Non-goals**
- The album *detail* viewing experience (that's its own decided work — see
  `album-experience-direction` memory / `HANDOFF.md` §3).
- The catalog→album *transition* (separate, still to brainstorm).
- Deciding what, if anything, lives below the albums (About, contact). The page
  **ends on the albums as a deliberate placeholder** — the owner isn't ready to
  decide that yet.
- Adding/removing albums or changing cover selection (still 28, covers unchanged).

**Anti-goals (would make this a failure even if it "works")**
- A reveal that feels like a flashy "the collection assembles for you" moment —
  explicitly rejected as too in-your-face.
- Any scroll-jacking / hijacked scroll to stage a reveal.
- A reveal with movement (slide/scale). It must be **opacity-only**, like the landing.
- The catalog running near edge-to-edge horizontally (today's look the owner wants softened).

---

## 3. Constraints

- **Repo ESLint is strict** (build does not fail on it, but keep it clean): no
  `Math.random` in render — do randomization in effects/rAF; no synchronous
  `setState` in effect bodies; media-query reads via `useSyncExternalStore`
  (`usePrefersReducedMotion` already exists).
- **Reduced motion:** when set, covers appear immediately, no fade (mirror the
  existing `.card` reduced-motion handling and the landing's behavior).
- **Perf:** 28 covers, fine. Reveal must use one IntersectionObserver (or a CSS
  `view()` timeline), not a per-tile listener. `next/image` lazy loading stays.
- **Masonry packing is measured-width based** (`AlbumMasonry` reads
  `getBoundingClientRect().width` in a `ResizeObserver`, feeds `computeRowSpan`).
  The reveal must not interfere with that packing (fade opacity, never height).
- Next 16 / Turbopack. `view()` scroll-driven timelines are already used in the repo.

---

## 4. Approaches considered

**A. Continuous scroll-reveal — CHOSEN.** Each cover fades in as it enters the
viewport, opacity-only, with a longer beat before it starts and a wide random
scatter so covers surface in a loose order. Reuses the repo's proven pattern
(the old `GalleryReveal` used a CSS `view()` timeline; an IntersectionObserver +
random delay also works and gives easy control of beat/scatter). Cheap, scales,
honest to natural scrolling.

**B. Orchestrated "front-loaded assembly."** On arrival, the first ~9 covers
(including below the fold) fade in together as one staggered assembly; the rest
reveal row-by-row. **Built in the spike and rejected:** with large covers only
~3 are on screen at once, so the "assembly" read thin, and the owner found it too
in-your-face. Row-by-row felt more digestible.

**C. Threshold "breath."** A brief near-black hold as the section claims the
screen, then the reveal. **Rejected for the entrance** — it means holding/hijacking
the scroll mid-page, which fights the viewer. The "breath" idea is **reserved for
the catalog→album transition**, where a threshold actually belongs.

---

## 5. The decided design

### 5a. Page structure
- Homepage becomes `Landing → Reel → Albums`, ending on the albums.
- The catalog (the existing `ProjectsCatalog` / `AlbumMasonry`) is rendered on the
  homepage in the slot the gallery vacates.
- **No dedicated catalog page.** `/projects` is kept as a **redirect** to the
  homepage albums section, so existing links survive.
- The **"Albums" nav item** smooth-scrolls to the albums section on the homepage
  instead of navigating to a route. (Builder's call: anchor id + smooth scroll,
  reusing the existing homepage hash-scroll handling that served `#gallery-section`.)
- Gallery removal (per `HANDOFF.md` §2) is a **prerequisite** and part of this
  work: remove `GalleryReveal` from `page.tsx`, drop the Gallery nav item and its
  hash handling, retire the now-dead gallery code. Follow that checklist; don't
  duplicate it here.

### 5b. Catalog composition (softened)
- **Keep 3 columns** on desktop (unchanged default). Keep the existing responsive
  steps (2 cols ≤1024, 1 col ≤620) unless the builder finds they fight the new width.
- **Narrow the section:** tighten the masonry's `max-width` from `1200px` so there's
  a clear horizontal buffer each side rather than near-full-width. Builder's call on
  the exact value; **~1120px** matched the owner's reference in the spike. The
  `.header` max-width should track the grid so the "Albums" heading stays aligned.
- Everything else about the catalog is unchanged: natural-ratio weave
  (`orderAlbumsForLayout`), gradient-scrim title captions, spotlight hover,
  `computeRowSpan` packing.

### 5c. The reveal (entrance)
- **Opacity-only** fade. No transform, no scale — faithful to the landing.
- Easing: Material standard `cubic-bezier(0.4, 0, 0.2, 1)`; fade duration ~1.5s
  (matches the landing's soft fade feel).
- **Trigger per cover on its own entry** into the viewport (row-by-row), via a
  single IntersectionObserver (or a CSS `view()` timeline if the builder prefers;
  if `view()`, achieve the scatter with a per-tile random delay set once in an
  effect, never in render).
- **Beat:** a short pause (~350ms) after a cover enters before its fade begins, so
  the reveal doesn't snap in instantly on arrival.
- **Scatter:** a wide random delay (~1.3s window) on top of the beat, so covers in
  a row surface in a loose, unpredictable order rather than lockstep.
- **No front-load / no arrival batch.**
- **Reduced motion:** covers render visible immediately, no fade, no observer-driven
  opacity.

### 5d. Tunables explicitly left to the builder (feel, not structure)
- Exact `max-width` for the narrowed section (start ~1120px).
- Beat duration (~350ms) and scatter window (~1.3s) — single numbers, dial to taste.
- IntersectionObserver threshold / `rootMargin` (spike used `threshold 0.06`,
  `rootMargin: '0px 0px -4% 0px'`).
- Gap value if the narrower width wants a different gutter than the current 22px.
- Whether the reveal lives in `AlbumMasonry` (reused everywhere) or is a homepage-only
  wrapper. Since there's no separate catalog page anymore, baking it into
  `AlbumMasonry` is simplest, but the builder decides.

---

## 6. What this touches (for planning)

- `src/app/page.tsx` — remove `GalleryReveal`; render the catalog in its place;
  add the albums section anchor.
- `src/components/Projects/AlbumMasonry.tsx` — add the opacity-only scroll reveal
  (beat + scatter), reduced-motion aware; must not disturb the measured-width
  packing.
- `src/components/Projects/projectsCatalog.module.css` — narrow `max-width`
  (grid + header); reveal start/transition styles.
- `src/app/projects/*` — convert the route to a redirect to the homepage albums section.
- `src/components/Header/Header.tsx` (+ css) — "Albums" → smooth-scroll to section;
  remove the "Gallery" nav item.
- Gallery removal / dead-code retirement per `HANDOFF.md` §2 and §7.

**Verification:** `npx tsc --noEmit`, `npm run build`, `npm run lint` (add no new
lint problems beyond the 7 pre-existing). No test framework in the repo. Confirm
live in Chrome: reveal fires on scroll-in, opacity-only, scattered, reduced-motion
disables it, `/projects` redirects, nav scrolls, no FOUC, packing intact.

---

## 7. Builder calls already made (for the owner to sanity-check while reading)

- Narrowed `max-width` target of **~1120px** (vs. today's 1200px) — a starting
  point, tunable.
- `/projects` becomes a **redirect** rather than being deleted (keeps old links alive).
- Reveal baked into `AlbumMasonry` rather than a homepage-only wrapper, since the
  separate catalog page is going away.
- IntersectionObserver chosen over a pure CSS `view()` timeline as the default,
  because it makes the beat + scatter trivial to express; builder may swap if
  `view()` proves cleaner.

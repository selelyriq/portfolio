# Design — Draft 4: the cinematic album view

_Date: 2026-12-30 · Status: approved direction, ready to plan_

The core "glass" moment of the site. Validated by the reference mockup
`public/album-4.html` (Japan, throwaway — **do not commit**), which is an accurate
spec of the feel. Context: `album-experience-direction` memory, `HANDOFF.md`
§3a–3d. Meets the catalog→album transition at the title card
(`2026-12-30-catalog-to-album-transition-design.md`).

---

## 1. Intent / the why

An album should be *experienced*, not shown — "glass, not paper" (see
`portfolio-design-philosophy`). You don't scan a grid of thumbnails; you move
through a dark, cinematic sequence with a rhythm of **peaks and valleys**, as if
walking a gallery hall: "be there with me, see through my eyes." It replaces the
current `AlbumView` (a plain thumbnail grid + lightbox).

---

## 2. Goals / non-goals / anti-goals

**Goals**
- A dark, full-screen **vertical scroll per album**, peaks (solos) and valleys (clusters).
- Solos land like moments: full-viewport, uncropped, their own color glowing behind,
  a proximity snap that *catches* you, a cinematic fade + scale drift.
- Clusters are calmer connective tissue — duos/trios with a soft shared glow.
- Opens as the transition's title card (name on black, glow blooms up), then descends.
- **Curation-ready:** which photos are solos is data, hand-pickable per album later,
  with an automatic fallback now.

**Non-goals**
- No lightbox / zoom / full-res click — **the scroll is the entire viewing mode**.
- No captions or words anywhere in the scroll.
- Not the catalog, entrance, or transition mechanics (separate, done/designed).
- Hand-curating all 28 albums now — that happens later, album by album.

**Anti-goals**
- Anything that reads as "a grid of photos to inspect."
- Valleys as loud as peaks (clusters must stay quieter than solos).
- Per-photo busyness that competes with the solo moments.
- Motion that fights the scroll, or that can't be turned off for reduced motion.

---

## 3. Constraints

- Next 16 / Turbopack. Route `/album/[id]`; data from `src/data/projects.ts`
  (auto-generated — **never hand-edit**; each image has real `width`/`height`).
- Repo ESLint strict (no `Math.random` in render; no sync `setState` in effects;
  media queries via `usePrefersReducedMotion`).
- **Perf is the main risk.** The glow is a second, blurred copy of images. Solos =
  1 extra blurred load each; clusters = 1 shared wash. Must lazy-load, keep glow to
  near-viewport, and go gentle on mobile (blur is expensive). ~20–44 photos/album.
- `view()` scroll-driven timelines + CSS `scroll-snap` are already proven in the repo
  and in the mockup — they are the mechanism (see §4).
- **Reduced motion:** snap off, animations off, everything shown static.

---

## 4. Approach (one sensible way — proven by the mockup)

Mirror the mockup's **CSS-driven technique**, and add a data/logic layer on top:
- **Scroll-snap:** `scroll-snap-type: y proximity` on the scroll container; the intro
  and each solo are `scroll-snap-align: center` (they *catch* you); clusters do not
  snap (they flow past).
- **Animation:** pure CSS `animation-timeline: view()` — solos get the cinematic
  fade+scale (`cine`), clusters get a `rise` on entry. No per-element JS animation,
  no framer, no scroll listeners for the motion itself.
- **Structure built from data:** a pure **rhythm-builder** turns a project (+ optional
  curation) into an ordered list of blocks; the component renders solos and clusters
  from that list.

Rejected: JS/IntersectionObserver-driven animation — heavier, and the CSS timelines
already do it smoothly and declaratively. The mockup settled this.

---

## 5. The decided design

### 5a. The sequence
`Title card (intro) → solo → cluster → solo → cluster → … → end beat`, the whole
thing dark, snapping on solos, flowing through clusters.

### 5b. Intro / title card
The album name on black, a "scroll" cue, snap-centered — this **is** the transition's
title card (black first-paint → name fades in → the first solo's color blooms up from
the bottom). See the transition design; Draft 4 owns this screen as its first section.

### 5c. Solos (peaks) — per the mockup
- 100vh, `scroll-snap-align: center`, `overflow: hidden`.
- **Glow:** the same photo, blurred heavily (≈`blur(70px) brightness(.38)
  saturate(1.2)`, opacity ≈.55), oversized behind the image — the room takes the
  photo's color.
- **Main image:** `object-fit: contain`, ≈86vw/82vh max, soft drop shadow.
- **Cinematic drift** on `view()`: fade in + scale ~1.08→1.0 as it enters, fade +
  settle as it leaves (the `cine` keyframes).

### 5d. Clusters (valleys)
- Duos (2-up) or trios (3-up), centered, `max-height` per image so they read as a
  calmer group; stack to 1 column on mobile.
- **Rise-in** on `view()` (`entry 0%→~65%`).
- **Shared ambient wash** (the one change from the mockup): a single soft, low-opacity
  glow behind the whole group, derived from the cluster's own photos (blurred blend /
  dominant color). Dimmer than a solo's glow so valleys stay quieter than peaks.
  (Builder's call on deriving it: cheapest is a blurred copy of the first cluster
  image at low opacity; a true multi-image blend is a nice-to-have.)

### 5e. Hero/solo selection — curation with automatic fallback
- **New file `src/data/albumCuration.ts`** (hand-maintained, *not* generated): maps
  `projectId → { heroes: string[] }` — the image ids that should be solos. Optionally
  an explicit block order later. This lives **outside** `projects.ts` so the generator
  never clobbers it.
- **Pure rhythm-builder** `buildAlbumRhythm(project, curation?) → Block[]`, where
  `Block = { type: "solo"; image } | { type: "cluster"; images: Image[] /* 2–3 */ }`.
  Pure, deterministic, node-checkable like `albumLayout.ts`.
  - **With curation:** the listed heroes become solos in album order; the remaining
    images fill into clusters (duos/trios) in the gaps between them.
  - **Without curation (fallback):** auto pattern ≈ **1 in 3 photos as solos**,
    alternating solo → cluster, mixing duos and trios so the rhythm varies (the
    mockup's Japan cadence: 14 solos across 44). Exact rule is a builder tunable;
    the *feel* (≈1/3 solos, alternating, varied cluster sizes) is the target.

### 5f. End-of-album beat
After the last solo, a quiet **black end panel**: snap-centered, a small **"← Albums"**
that returns to the catalog (via the transition — reverse breath if that ships).
A faint **next-album** teaser is a nice-to-have, not v1.

### 5g. Behaviors / details
- **No lightbox, no captions.** Clicking does nothing (or only the back affordance).
- **Reduced motion:** `scroll-snap-type: none`, all `view()` animations off, images
  shown at rest, glows static (or omitted).
- Wide/pano images as solos use `contain` (no crop), as in the mockup.

### 5h. Tunables left to the builder (feel, not structure)
- Solo glow blur/brightness/opacity; cluster wash opacity (quieter than solos).
- The `cine` / `rise` curves and `view()` ranges.
- The exact auto fallback ratio and duo/trio mix.
- Snap strictness (proximity vs mandatory — mockup uses proximity).
- How aggressively glows are limited to near-viewport for perf.

---

## 6. What this touches (for planning)

- `src/components/Gallery/AlbumView.tsx` + `albumView.module.css` — **replaced** by
  the cinematic view (or a new component the route points to). Current lightbox logic
  retired here (`ImageLightbox` can then be removed if nothing else uses it).
- `src/app/album/[id]/page.tsx` — renders the new view; owns the title-card opening
  (shared with the transition).
- **New:** `src/data/albumCuration.ts` (curation map) and a pure rhythm-builder
  module (e.g. `albumRhythm.ts`) + its node check.
- Ties into the catalog→album transition (title card = this view's intro) and the
  entrance (unchanged).

**Verification:** `tsc` / `build` / `lint` clean (no new problems vs. baseline);
rhythm-builder node-checked (`--experimental-strip-types`) like `albumLayout.ts`.
Chrome: scroll an album — solos snap + drift, clusters rise with a soft shared wash,
glows load lazily without jank, reduced-motion disables snap + motion, no lightbox,
end beat returns to the catalog. Check a 40+ photo album on mobile for glow perf.

---

## 7. Builder calls already made (owner to sanity-check)

- **No lightbox** — the scroll is the whole viewing mode (owner decision).
- **Cluster glow = one shared ambient wash** from the cluster's own photos, dimmer
  than solos (owner decision).
- **Curation model:** `albumCuration.ts` (hand-maintained) + pure rhythm-builder,
  auto ~1-in-3 fallback until albums are curated (owner's architecture decision).
- **End beat:** quiet black panel + "← Albums"; next-album teaser deferred.
- **Mechanism:** CSS `view()` timelines + CSS scroll-snap (proven by the mockup),
  not JS-driven animation.

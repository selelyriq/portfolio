# Handoff — portfolio-site

_Last updated: 2026-12-28 • Branch: `no-infinite-scroll` (off `main`) — pushed; PR opened against `main`_

This supersedes the earlier handoff. It is written **high-context** so the next
session can continue without re-deriving anything.

---

## 0. TL;DR — where things stand right now

- Branch `no-infinite-scroll` has **two new commits this session** on top of the
  prior gallery/framer work:
  - `316b63a` Fix mobile landing: signature, grid cascade, middle layer, glow
  - `fccbab5` Harden lightbox, respect reduced motion, self-host signature font
- Working tree is **clean of code changes** right now. The only uncommitted items
  are the long-standing, intentionally-excluded `public/images/landing*` deletions
  (40 files), a stray `copy_6DB317E6-…mov` in the repo root, and this `HANDOFF.md`
  (untracked).
- **RESOLVED (this session):** the "black box" was a **hard horizontal seam**
  between the landing and the VideoSection, visible only at **mobile widths**.
  Root cause: the mobile `@media (max-width: 768px) .landing` rule set
  `overflow: hidden`, which clipped the blurred photo-glow halo dead at the
  section's bottom edge — a guillotined line, lit content above, pure black
  below. Desktop was unaffected because its base rule is `overflow-x: clip`
  (vertical overflow visible), so the glow fades past the seam. **Fix:** the
  mobile rule now matches desktop — `overflow-x: clip; overflow-y: visible`.
  One-rule, mobile-only CSS change in `landingPage.module.css`; verified
  in-browser (no hard line, no horizontal scrollbar). See §5.
- **ALSO RESOLVED (this session):** particles were **invisible on real phones**
  (but fine when resizing a desktop browser). Cause: `.particle` rested at
  `opacity: 0` and relied entirely on the float animation to become visible;
  on devices the OS can disable animations (iOS Low Power Mode, Android
  battery-saver "remove animations") **without** setting
  `prefers-reduced-motion`, so the media-query fallback was missed and every
  particle stayed at opacity 0. Fix in `particleField.module.css`: rest at
  `opacity: var(--op)` and floor the keyframes at `calc(var(--op) * 0.45)`
  instead of 0, so particles stay visible even when the animation never runs.
  Proven in-browser by disabling animations and confirming all 39 stay visible.
- **Note on the earlier mis-fix:** the previous assistant's additive "gradient
  blend" idea (a glow bridging the seam) was the *wrong lever* — added light
  near the seam just got clipped and made the cut sharper. It was prototyped in
  the browser only and **never written to any file**. The clip was the issue.
- **DO NOT** re-implement a two-`<img>`-per-cell cross-dissolve on the landing.
  It has caused performance problems "before" (per the user) and again this
  session. It was reverted. See §5 for why and what not to repeat.

---

## 1. Commit history on this branch (newest first)

```
316b63a  Fix mobile landing: signature, grid cascade, middle layer, glow   (this session)
fccbab5  Harden lightbox, respect reduced motion, self-host signature font (this session)
a049845  Stagger landing photo fade-ins on initial load                    (prior)
770111e  Remove framer-motion, speed up gallery scrub, randomize landing   (prior)
4384814  Replace homepage infinite-scroll with a scroll-assembling gallery (prior)
```

Attribution convention in use for commits this session:
`Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>`.

---

## 2. This session's work — detail

### 2a. Lightbox hardening — `src/components/Gallery/ImageLightbox.tsx` (+ `imageLightbox.module.css`)
Was: touch-swipe only, instant unmount on close, no a11y.
Now:
- **Keyboard:** `Esc` closes, `←/→` navigate (respects `disablePrev`). Global
  `keydown` listener, active only while open.
- **Scroll-lock:** `body` overflow locked while open, restored on close.
- **Focus management:** focus moves into the dialog on open and returns to the
  triggering gallery tile on close. Added `role="dialog"`, `aria-modal`, `tabIndex=-1`.
- **Exit fade (re-added):** a `closing` state keeps the component mounted for
  `EXIT_MS` (250ms) so the fade-out plays, then calls `onClose`. Reduced motion
  closes instantly (checks `matchMedia` directly in `requestClose`). CSS adds
  `lbOut` / `lbBackdropOut` keyframes + `.lightboxClosing` / `.backdropClosing`.
- All hooks were moved **above** the `if (!isOpen || !image) return null` early
  return (Rules of Hooks).
- Album-navigation click still uses `onClose` directly (route change, no fade).

### 2b. Reduced motion — new hook + `LandingPage.tsx`
- New `src/hooks/usePrefersReducedMotion.ts` — `useSyncExternalStore` wrapper over
  `(prefers-reduced-motion: reduce)`. SSR returns `false` (deterministic hydration).
  This is the repo's standard pattern for media-query reads.
- `LandingPage` passes `reduceMotion` into every `CyclingCell`. Under reduced
  motion the landing **holds its first image**: no stagger delay, no cross-fade
  cycle, `transition: none`.
- `ParticleField` and the gallery (`galleryReveal.module.css`) already respected
  reduced motion before this session.

### 2c. Signature font — self-hosted graft (the big one)
Problem fixed: the name was set in `"SignPainter"`, a **macOS-only** system font;
everyone else fell back to generic `cursive`. The name is the brand mark.

Solution — a per-letter **graft**, self-hosted via `next/font/google` (downloaded
at build, served from our origin, zero runtime external requests):
- `src/app/layout.tsx` loads **two** faces:
  - `Allura` → CSS var `--font-signature` (lowercase + the capital **S**)
  - `Pinyon_Script` → CSS var `--font-signature-cap` (just the capital **L**)
  - Both variable classes are applied on `<html className={`dark ${signature.variable} ${signatureCap.variable}`}>`.
- `landingPage.module.css`:
  - `.nameText` → `font-family: var(--font-signature), …; font-style: italic;`
    `font-size: 3.2rem` (desktop); `padding-right: 0.35em` **(required — the faux
    italic shears the final "e" past the box and it gets clipped without this).**
  - `.nameCapL` → `font-family: var(--font-signature-cap), "Pinyon Script", cursive;`
- `LandingPage.tsx` JSX: `<span className={styles.nameText}><span className={styles.nameCapL}>L</span>yriq Sele</span>`
  (kept on **one line** so no JSX whitespace creeps between `L` and `yriq`).
- The displayed text was changed from the old **mathematical-script Unicode
  glyphs** (`𝐿𝓎𝓇𝒾𝓆 𝒮𝑒𝓁𝑒`) to plain `Lyriq Sele` — those glyphs are not in the
  font's Latin subset and were silently falling back.

How we chose it: rendered ~20 candidate fonts in throwaway HTML served locally and
screenshotted. User rejected casual/brush scripts, wanted "formal and elegant,"
narrowed to Great Vibes vs Allura, then asked for a blend. A per-capital audit
showed the user liked **Pinyon's `L`** and **Allura's `S`** → the graft above.

### 2d. Mobile landing — `landingPage.module.css` (768px + 480px blocks, and end-of-file)
Four fixes, all mobile-only (desktop untouched):
- **Signature sizing/position:** `2.2rem` (≤768px), `1.9rem` (≤480px), overlay
  `right: 4%` (was 15%, which overlapped the photos). Verified 0 overlapping cells.
- **Grid cascade:** mobile `.grid` `row-gap` was `2rem` (diamonds sat spaced
  apart) → **`2px`** so the rotated diamonds interlock into the same diagonal
  cascade as desktop.
- **Middle layer restored:** the small "in-between" photos (`.gridMiddle`) were
  `display:none` on mobile; now shown, repositioned `left: 41%`,
  `transform: translateX(-50%)`, `top: 70px`, `row-gap: 72px`, cells `46×80`.
- **Glow restored:** `.gridBlur` was `display:none` on mobile; now shown, centered
  `left: 50%` + `translateX(-50%)`, cells `95×165`.

**CRITICAL CSS GOTCHA (cost real time this session):** the base `.nameOverlay`
and `.nameText` rules are defined **after** the `@media` blocks in the file. With
equal specificity, source order wins, so mobile `.nameText`/`.nameOverlay`
overrides placed *inside the mid-file media queries silently lost to the base
rules.* The mobile **name** overrides therefore live in a dedicated media block
**appended at the very end of the file** (after the base rules). `.grid`/`.cell`
mobile overrides work mid-file only because their base rules come *before* the
media queries. If you add more mobile name tweaks, put them at the end too.

---

## 3. Tuning knobs (current values)

- **Signature:** desktop size `.nameText { font-size: 3.2rem }`; mobile `2.2rem`
  (≤768) / `1.9rem` (≤480); position `.nameOverlay { right: 15% }` desktop,
  `right: 4%` mobile; opacity `rgba(255,255,255,0.85)`; `padding-right: 0.35em`
  (do not remove — trailing-e clip). Swap the whole face by changing the two
  `next/font` imports in `layout.tsx`.
- **Mobile middle photos:** `.gridMiddle { left: 41% }` (user tuned this by
  eye: started 50% → 46% → 36% → **41%**), cells `.cellMiddle { 46×80 }`.
- **Mobile glow:** `.gridBlur { left: 50% }`, `.cellBlur { 95×165 }`.
- **Landing cross-fade cycle** (`LandingPage.tsx`): `FADE_IN_DURATION` 2s,
  `FADE_OUT_DURATION` 1.2s, `MIN_HOLD`/`MAX_HOLD` 3.5–7s, `ENTER_STAGGER` 2200ms.
- **Gallery hero scrub:** `STAGGER_SPAN` 0.5, `RESOLVE_WINDOW` 0.26 in
  `GalleryReveal.tsx`; scale 1.5 / blur 10px in `galleryReveal.module.css`.

---

## 4. Landing cross-fade — how it works today (context for the open issue)

`CyclingCell` in `LandingPage.tsx` is a **single `<img>`** per cell. Its cycle:
`in` (fade opacity 0→maxOpacity, hold a random 3.5–7s) → `out` (fade
maxOpacity→0) → swap `src` to a fresh non-displayed photo → `in` again. A global
`displayedSrcs` Set prevents two cells showing the same photo. `maxOpacity` is 1
for main/middle layers, 0.55 for the blurred glow layer.

Consequence: during the `out`→swap→`in` window a cell passes through
`opacity ≈ 0`, briefly revealing the `#0a0a0a` background — i.e. a transient dark
diamond. **This may or may not be the "black box" the user means — unconfirmed.**

---

## 5. ⚠️ The reverted cross-dissolve — DO NOT REPEAT

This session the assistant assumed the "black box" was the cross-fade-to-black in
§4 and rewrote `CyclingCell` into a **two-layer cross-dissolve** (a persistent
`base` `<img>` kept fully opaque while an `overlay` `<img>` faded in on top, then
committed as the new base). It worked visually (DOM scan showed 0 black cells) but:
- The user said **"that's not what i meant"** — wrong target.
- The user said this two-layer approach has **"caused hella performance issues"**
  before. Two `<img>` elements per cell across ~24 landing cells (10 main +
  4 middle + 10 blur), each decoding/compositing independent layers during
  overlapping transitions, is the perf trap.
- It was **reverted** via `git checkout HEAD -- src/components/Landing/LandingPage.tsx`.
  The file is back to the single-`<img>`, phase-based `CyclingCell` (the
  `fccbab5` version).

**Update (resolved):** the user illustrated it — it was the **mobile section
seam** (a hard horizontal line), not the cross-fade at all. Fixed via the landing
`overflow-y` change described in §0. The single-`<img>` `CyclingCell` was left
untouched, and the two-layer dissolve stays off the table. Keep landing cells
**single-image**; do not add a second per-cell image layer.

---

## 6. Prior work recap (still current, condensed from the earlier handoff)

- **Homepage gallery** — `src/components/Gallery/GalleryReveal.tsx` (+ module css):
  full 354-photo CSS-columns masonry, lazy-loaded in batches of 24 via one
  IntersectionObserver sentinel. First 24 "hero" tiles scroll-scrub a centered
  150%→100% zoom-out + blur, driven by **one** rAF scroll listener writing `--p`
  on the section; each tile derives zoom/blur/opacity in pure CSS `calc`. Tail
  tiles reveal via native `animation-timeline: view()` (`@supports`-guarded).
  Per-load randomized (shuffle in an effect, SSR deterministic). Shared
  `ImageLightbox`. The standalone `/gallery` route was removed; the "GALLERY" nav
  item smooth-scrolls to `#gallery-section` (`Header.tsx`).
- **framer-motion fully removed** (`770111e`): all five users converted to CSS /
  light JS. Raw client JS 962.5 KB → 707.9 KB. `src/app/page.tsx` is a server
  component. Page order: `LandingPage → VideoSection → GalleryReveal → AboutSection`.
- **Landing** — diamond grid of cross-fading photos in 3 layers (main sharp,
  small middle, blurred glow), `ParticleField`, script name overlay, pulsing
  scroll chevron. Randomized selection per reload; `CyclingCell` keyed to
  `initialSrc` so it remounts with the random pick.

---

## 7. Known state / caveats

- **Uncommitted, intentionally excluded:** 40 deleted files under
  `public/images/landing/` and `landing-blur/` (pre-existing, unrelated), plus the
  stray `copy_6DB317E6-…mov`. Decide their fate separately. Every commit this
  session staged specific files only and left these alone.
- **Lint baseline = 7 problems, all pre-existing in untouched files:** `<img>`
  warning + the `setMainInit` setState-in-effect error (both `LandingPage.tsx`),
  and 4× `@typescript-eslint/no-explicit-any` across `VideoCell.tsx` /
  `VideoSection.tsx`. `npx tsc --noEmit` is clean. `npm run build` is green.
  (The reverted dissolve had briefly pushed lint to 8 via a second `<img>`; the
  revert returns it to 7.)
- **The repo's ESLint is strict:** no `Math.random` in render (do it in effects /
  deferred via rAF), no synchronous `setState` in effect bodies (only in
  callbacks/timeouts), media-query reads via `useSyncExternalStore`.
- **Verification note:** this session's visual checks were done in the Chrome
  extension (Claude in Chrome). Two things learned:
  - `resize_window` does **not** change the rendered viewport / `window.innerWidth`
    on its own — screenshots stayed 1512px wide regardless. Mobile only rendered
    once the **actual OS browser window was narrowed** (the user did this; then
    `innerWidth` read 500 and screenshots + DOM reflected mobile). To test mobile:
    ask the user to narrow their window, or drive layout checks via
    `javascript_tool` reading `getBoundingClientRect()` / computed styles.
  - Font selection was done with throwaway HTML served from a local
    `python3 -m http.server` on a scratch dir (the extension refuses `file://`).
    That server + its temp files are gone; nothing font-comparison-related is in
    the repo.

---

## 8. Key files

- `src/app/layout.tsx` — next/font (Allura + Pinyon_Script), html font-vars, metadata.
- `src/components/Landing/LandingPage.tsx` — diamond grid, `CyclingCell`
  (single-image cross-fade), preload, name overlay, scroll indicator, reduceMotion.
- `src/components/Landing/landingPage.module.css` — all landing layout incl. the
  mobile blocks and the end-of-file mobile name overrides (see §2d gotcha).
- `src/components/Landing/ParticleField.tsx` / `particleField.module.css`.
- `src/components/Gallery/GalleryReveal.tsx` / `galleryReveal.module.css` — masonry.
- `src/components/Gallery/ImageLightbox.tsx` / `imageLightbox.module.css` — lightbox.
- `src/hooks/usePrefersReducedMotion.ts` — reduced-motion hook.
- `src/components/Header/Header.tsx` — nav; GALLERY scrolls to `#gallery-section`.

---

## 9. How to run

- `npm run dev` → http://localhost:3000 (Next 16.2.9, Turbopack). `node_modules` present.
- `npm run build` + `npm run lint` + `npx tsc --noEmit` to verify.
- A dev server may already be running on :3000 (started with `npm run dev`).

---

## 10. Suggested next steps / open questions

1. ~~**Wait for the user to illustrate the "black box"** and fix it.~~ **DONE** —
   it was the mobile landing→video seam (hard line), fixed via the landing
   `overflow-y: visible` change (see §0 / §5). No second image layer involved.
2. Decide the fate of the deleted `public/images/landing*` files and the `.mov`.
3. User mentioned wanting to **replace a few landing photos** later (not yet done).
4. When happy: merge `no-infinite-scroll` → `main` (no PR opened yet; nothing pushed).
5. Optional polish noted earlier but not done: bring the landing hero onto
   `next/image` for LCP; soften the hard section seams (landing→video→gallery);
   drop blur from the back half of hero scrub tiles if mid-range phones jank.

# Design — Catalog → album transition: the "descent"

_Date: 2026-12-30 · Status: approved direction, ready to plan_

Validated with a throwaway spike (`public/transition.html`, served on
`localhost:3000` — **do not commit**). Context: `HANDOFF.md` §3c-next, and the
`album-experience-direction` memory. Pairs with the entrance design
(`2026-12-30-homepage-entrance-albums-reveal-design.md`).

---

## 1. Intent / the why

Today, clicking a cover is an instant route swap into `AlbumView` — no sense of
going anywhere. The transition should make entering an album feel like
**descending into one story**: you leave the grid of many behind and sink into one
world. And it should **echo the site's own opening** — the landing holds black and
fades in the signature before the photos arrive; now each album holds black and
fades in *its name* before its story arrives. The album entrance is a small echo
of the site entrance.

---

## 2. Goals / non-goals / anti-goals

**Goals**
- Entering an album feels like a deliberate threshold, not a page swap.
- The sequence mirrors the landing cutscene (black → name → world blooms in).
- Downward motion throughout — it reads as a *descent*.
- Seamless: no flash, no visible route change, no "loading" feel.
- Keeps the real, shareable `/album/[id]` routes.

**Non-goals**
- The album *detail* view itself (Draft 4 — solos + clusters). This transition
  ends at the top of that view and hands off to it.
- Changing the catalog or the homepage entrance (separate, shipped work).

**Anti-goals**
- A flashy per-cover "zoom into the image" transition (we chose the environment
  descending, not the cover as a vehicle).
- A title card that's a busy "cover page" — it's **just the album name**.
- The album's color **popping** in — it must bloom in gently, after the name.
- Scroll-jacking. The descent is: a click-triggered fade, then normal scrolling.

---

## 3. Constraints

- Next 16 / Turbopack. The catalog is on the homepage; album is `/album/[id]`.
- Repo ESLint strict (no `Math.random` in render, no sync `setState` in effects,
  media queries via `usePrefersReducedMotion`).
- **Reduced motion:** no fades/holds — navigate and show the album opening
  immediately (name visible, glow visible, no animation).
- Perf: the glow is a blurred copy of the first image; one layer, lazy, fine.

---

## 4. Approaches considered

**A. Route nav with the black as the seam — CHOSEN.** Clicking a cover fades the
catalog to black; once black, the browser navigates to `/album/[id]`; that page
**first-paints black** and runs its own opening (name → glow). Because both sides
are black, the route swap is hidden inside the darkness — invisible, no special
APIs. The breath and the seam are the same moment. Preserves the routes.

**B. Cross-page View Transitions API.** The held black *beat* is awkward to express,
browser/Next support is fussier, and the black seam already hides the swap. No gain.

**C. Album as an in-place overlay (no route).** Fully controllable, but discards the
`/album/[id]` route (deep-linking/sharing) unless shallow routing is bolted on, and
adds overlay state. We deliberately built those routes. Rejected.

---

## 5. The decided design

### 5a. The sequence (validated timings from the spike — all tunable)
1. **Click a cover → catalog fades to black** (~650ms, `cubic-bezier(.4,0,.2,1)`).
2. Once black, **navigate**; the album page first-paints black (the seam).
3. **Held breath** (~400ms) on black.
4. **Album name fades in**, centered on black (~1200ms) — just the name, nothing else.
5. **Longer pause (~1150ms after the name), then the album's color blooms in** over
   ~2.3s — **bottom-weighted**: most of the card stays black, the glow pools at the
   bottom and pulls the eye down toward the scroll. (The glow is a blurred copy of
   the album's first image, bleeding up from the arrival below — the same ambient
   glow Draft 4 uses.)
6. A **scroll hint** appears; **scrolling down fades the name out** and descends into
   the first image — where **Draft 4** takes over.

### 5b. Mechanism
- The **title card is the first screen of the album page** (full-viewport, black,
  name centered). Below it is the album body (Draft 4 later; see 5d).
- The album page's **initial paint is black** so the route swap under the fading
  catalog is seamless. The opening sequence (name → glow) is **intrinsic to the
  album page** and plays on any entry (direct deep-link / shared URL / the
  `/projects` redirect), *without* the catalog-fade departure, which only happens
  when arriving from the catalog.
- The catalog-side fade is a black overlay driven on cover click; navigate when it's
  fully black. (Owning the fade briefly past nav isn't required because the album
  paints black anyway — builder's call on the cleanest wiring.)

### 5c. Behaviors
- **Title fades out on scroll** (gone by ~55% of the first screen's scroll).
- **Glow stays** as you descend (it surrounds the first image).
- **Back:** browser-back returns to the catalog. A reverse "breath" (fade to black
  and back up into the catalog) is desirable but **nice-to-have**; a clean fade is an
  acceptable first version — builder's call, flag if costly.
- **Reduced motion:** navigate straight to the album with name + glow shown, no fades.

### 5d. Sequencing with Draft 4 (important)
The arrival below the title card **is** Draft 4, which isn't built yet. This
transition **ships now** as: catalog→black→title-card opening (name + bottom glow),
with the **current `AlbumView` sitting underneath** as a placeholder. When Draft 4
is built, it replaces that lower body; the title-card opening and the glow are
designed to be Draft 4's opening screen, so they carry straight over.

### 5e. Tunables left to the builder (feel, not structure)
- All timings in 5a (fade-to-black, breath, title fade, glow delay, glow fade).
- Glow opacity / blur / how far it bleeds up into the title card.
- Scroll distance over which the name fades out.
- Whether back plays the reverse breath or a plain fade.

---

## 6. What this touches (for planning)

- `src/components/Projects/AlbumMasonry.tsx` — cover click triggers the
  catalog-fade-to-black, then navigates (instead of a bare `<Link>`).
- `src/app/album/[id]/page.tsx` + the album view — a new **title-card opening**
  (black first-paint, name fade-in, bottom-weighted glow bloom), name-fade-on-scroll,
  reduced-motion handling. Current `AlbumView` stays as the body placeholder.
- A small amount of shared timing/constants; keep the landing's easing.
- No change to routing (routes intact) or the homepage entrance.

**Verification:** `tsc` / `build` / `lint` clean (no new problems vs. baseline).
No test framework. Chrome: click a cover → fade to black → name on black → glow
blooms bottom-weighted after the pause → scroll fades the name → descent into the
first image; direct `/album/[id]` opens the same way minus the catalog fade;
reduced-motion skips the animation; back returns to the catalog.

---

## 7. Builder calls already made (owner to sanity-check)

- **Approach A** (route + black seam), per the brainstorm.
- The album's **opening sequence is intrinsic to the album page**, so direct/shared
  links get the same cinematic open (minus the catalog departure fade).
- **Back** returns to the catalog; the reverse "breath" is nice-to-have, not required
  for v1.
- Ships against the **current `AlbumView`** as placeholder body; Draft 4 slots under
  the title card later.

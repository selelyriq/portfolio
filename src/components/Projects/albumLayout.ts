import type { Project } from "@/types";

/**
 * A "wide" album is one whose cover (first image) is landscape enough to read
 * as a wide accent in the masonry. Portrait and near-square covers are not wide.
 */
export function isWideCover(project: Project): boolean {
  const cover = project.images[0];
  return !!cover && cover.width > cover.height * 1.15;
}

/**
 * Reorder albums for the masonry so the few wide (landscape) covers are spread
 * to evenly spaced positions instead of clustering (two landed alone at the
 * bottom in source order). Non-wide albums keep their relative order. Pure and
 * deterministic; every input album appears in the output exactly once.
 *
 * Wide covers target indices round(k * N / (W + 1)) for k = 1..W, where N is the
 * total album count and W the number of wide covers.
 */
export function orderAlbumsForLayout(projects: Project[]): Project[] {
  const wides = projects.filter(isWideCover);
  const rest = projects.filter((p) => !isWideCover(p));
  const N = projects.length;
  const W = wides.length;

  const targets = new Set<number>();
  for (let k = 1; k <= W; k++) targets.add(Math.round((k * N) / (W + 1)));

  const out: Project[] = [];
  let wi = 0;
  let ri = 0;
  for (let i = 0; i < N; i++) {
    if (targets.has(i) && wi < W) out.push(wides[wi++]);
    else if (ri < rest.length) out.push(rest[ri++]);
    else out.push(wides[wi++]);
  }
  while (wi < W) out.push(wides[wi++]);
  while (ri < rest.length) out.push(rest[ri++]);
  return out;
}

/**
 * Masonry row span for a tile, derived from its column WIDTH and known aspect
 * ratio (width / height) — never from a measured height, which collapses once
 * the span is applied. Used with `grid-auto-rows: <rowUnit>px`.
 */
export function computeRowSpan(
  colWidth: number,
  ratio: number,
  gap: number,
  rowUnit = 1,
): number {
  const tileHeight = colWidth / ratio;
  return Math.max(1, Math.round((tileHeight + gap) / (rowUnit + gap)));
}

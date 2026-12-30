import type { Image, Project } from "@/types";

/**
 * A block in the cinematic album scroll: a full-screen "solo" peak, or a calmer
 * "cluster" valley of 2–3 photos. Produced by buildAlbumRhythm from a project's
 * images (+ optional curation). Pure and deterministic — node-checkable like
 * albumLayout.ts (only `type` imports, nothing resolved at runtime).
 */
export type AlbumBlock =
  | { type: "solo"; image: Image }
  | { type: "cluster"; images: Image[] };

/** Minimal shape of the curation map, duplicated here so this stays import-free. */
export type AlbumCurationMap = Record<string, { heroes: string[] }>;

// Split a run of images into groups of 2–3 (never a dangling 1).
function chunkRun(run: Image[]): Image[][] {
  const out: Image[][] = [];
  let i = 0;
  const n = run.length;
  while (i < n) {
    const rem = n - i;
    let size: number;
    if (rem <= 3) size = rem; // 1,2,3 -> all (a 1 is promoted to a solo by the caller)
    else if (rem === 4) size = 2; // 4 -> 2 + 2 (avoid 3 + 1)
    else size = 3; // 5+ -> take 3, re-evaluate
    out.push(run.slice(i, i + size));
    i += size;
  }
  return out;
}

function runToBlocks(run: Image[]): AlbumBlock[] {
  return chunkRun(run).map((group) =>
    group.length === 1
      ? { type: "solo", image: group[0] }
      : { type: "cluster", images: group }
  );
}

// Curated: the listed heroes are solos (in album order); images between them become
// clusters.
function buildFromCuration(images: Image[], heroes: Set<string>): AlbumBlock[] {
  const blocks: AlbumBlock[] = [];
  let buffer: Image[] = [];
  for (const img of images) {
    if (heroes.has(img.id)) {
      blocks.push(...runToBlocks(buffer));
      buffer = [];
      blocks.push({ type: "solo", image: img });
    } else {
      buffer.push(img);
    }
  }
  blocks.push(...runToBlocks(buffer));
  return blocks;
}

// Fallback: ~1 in 3 photos as solos, alternating solo -> cluster, clusters
// alternating duo/trio. Deterministic.
function buildAuto(images: Image[]): AlbumBlock[] {
  const blocks: AlbumBlock[] = [];
  let i = 0;
  let toggle = 0;
  while (i < images.length) {
    blocks.push({ type: "solo", image: images[i] });
    i += 1;
    if (i >= images.length) break;
    const size = toggle % 2 === 0 ? 2 : 3;
    toggle += 1;
    const group = images.slice(i, i + size);
    i += group.length;
    if (group.length === 1) blocks.push({ type: "solo", image: group[0] });
    else blocks.push({ type: "cluster", images: group });
  }
  return blocks;
}

/**
 * Turn a project's images into an ordered list of solo/cluster blocks. If the
 * project has curated heroes, those are the solos; otherwise the automatic rhythm
 * is used. Curation is passed in (not imported) so this module stays pure.
 */
export function buildAlbumRhythm(
  project: Project,
  curation: AlbumCurationMap = {}
): AlbumBlock[] {
  const images = project.images;
  if (images.length === 0) return [];
  const heroIds = curation[project.id]?.heroes ?? [];
  const valid = new Set(heroIds.filter((id) => images.some((im) => im.id === id)));
  return valid.size > 0 ? buildFromCuration(images, valid) : buildAuto(images);
}

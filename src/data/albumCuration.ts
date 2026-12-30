// Hand-maintained curation for the cinematic album view (Draft 4).
//
// Maps a project id (see src/data/projects.ts) to the image ids that should be
// shown as full-screen "solo" moments. The images between the heroes become the
// calmer duo/trio clusters, in album order.
//
// Albums not listed here (or listed with no heroes) fall back to the automatic
// rhythm in albumRhythm.ts (~1-in-3 photos as solos). Curate albums one at a time
// by adding entries below.
//
// Unlike src/data/projects.ts, this file is NOT generated — it is safe to hand-edit.

export interface AlbumCuration {
  /** Image ids (from projects.ts) to render as solos, in album order. */
  heroes: string[];
}

export type AlbumCurationMap = Record<string, AlbumCuration>;

export const albumCuration: AlbumCurationMap = {
  // Example — uncomment and fill with real image ids once you curate an album:
  // japan: { heroes: ["japan-1", "japan-7", "japan-18"] },
};

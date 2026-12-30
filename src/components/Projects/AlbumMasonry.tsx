"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import type { Project } from "@/types";
import { getImageUrl } from "@/utils/imageLoader";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { computeRowSpan, isWideCover } from "./albumLayout";
import styles from "./projectsCatalog.module.css";

// Fallback gap if the computed style can't be read; keep in sync with .grid gap.
const FALLBACK_GAP = 22;

// Reveal timing (feel, not structure — see design doc §5c/§5d). A short beat
// after a cover enters view, then a wide random scatter so covers surface in a
// loose order rather than a strict row-by-row march.
const REVEAL_BEAT = 350; // ms
const REVEAL_SCATTER = 1300; // ms

// Catalog→album transition: clicking a cover fades the catalog to black, then
// navigates. The album page opens on black too, so the route swap is hidden in
// the dark (the "black seam"). See the transition design doc.
const FADE_TO_BLACK = 650; // ms (also set as the veil's CSS transition)

export default function AlbumMasonry({ projects }: { projects: Project[] }) {
  const gridRef = useRef<HTMLDivElement>(null);
  const veilRef = useRef<HTMLDivElement>(null);
  const navigating = useRef(false);
  const router = useRouter();
  const reduceMotion = usePrefersReducedMotion();

  // Fade the catalog to black, then navigate into the album. Reduced motion skips
  // the fade (the <Link> navigates normally).
  const handleCoverClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    id: string
  ) => {
    if (reduceMotion || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    if (navigating.current) return;
    navigating.current = true;
    veilRef.current?.classList.add(styles.veilBlack);
    window.setTimeout(() => router.push(`/album/${id}`), FADE_TO_BLACK);
  };

  // Scroll-in reveal: each cover fades in (opacity only) once it enters the
  // viewport, after a beat + a per-cover random delay. One IntersectionObserver
  // for the whole grid; Math.random lives here in an effect, never in render.
  // Reduced motion shows every cover immediately (CSS also guards this).
  useEffect(() => {
    const grid = gridRef.current;
    if (!grid) return;
    const cards = Array.from(
      grid.querySelectorAll<HTMLElement>(`.${styles.reveal}`)
    );

    if (reduceMotion) {
      cards.forEach((card) => card.classList.add(styles.shown));
      return;
    }

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const delay = REVEAL_BEAT + Math.random() * REVEAL_SCATTER;
          window.setTimeout(() => entry.target.classList.add(styles.shown), delay);
          io.unobserve(entry.target);
        });
      },
      { threshold: 0.06, rootMargin: "0px 0px -4% 0px" }
    );

    cards.forEach((card) => io.observe(card));
    return () => io.disconnect();
  }, [projects, reduceMotion]);

  // Masonry packing: each tile's row span comes from its (stable) column width
  // and known aspect ratio, never from a measured height. Runs on mount and
  // whenever the grid resizes (viewport / column-count change).
  useEffect(() => {
    const grid = gridRef.current;
    if (!grid) return;

    const relayout = () => {
      const gap = parseFloat(getComputedStyle(grid).rowGap) || FALLBACK_GAP;
      grid.querySelectorAll<HTMLElement>("[data-ratio]").forEach((card) => {
        const width = card.getBoundingClientRect().width;
        if (!width) return;
        const ratio = parseFloat(card.dataset.ratio || "1") || 1;
        const next = `span ${computeRowSpan(width, ratio, gap)}`;
        // Only write when it changes — keeps the ResizeObserver from looping on
        // the height change its own writes would otherwise cause.
        if (card.style.gridRowEnd !== next) card.style.gridRowEnd = next;
      });
      grid.classList.add(styles.packed);
    };

    relayout();
    const ro = new ResizeObserver(relayout);
    ro.observe(grid);
    return () => ro.disconnect();
  }, [projects]);

  return (
    <>
    <div className={styles.grid} ref={gridRef}>
      {projects.map((project) => {
        const cover = project.images[0];
        const ratio = cover ? cover.width / cover.height : 1;
        const wide = isWideCover(project);
        return (
          <Link
            key={project.id}
            href={`/album/${project.id}`}
            onClick={(e) => handleCoverClick(e, project.id)}
            className={`${styles.card} ${styles.reveal}${wide ? ` ${styles.wide}` : ""}`}
            data-ratio={ratio}
            style={{ aspectRatio: `${cover?.width ?? 1} / ${cover?.height ?? 1}` }}
          >
            {cover && (
              <Image
                src={getImageUrl(cover.src)}
                alt={cover.alt}
                fill
                className={styles.thumbnailImage}
                sizes={
                  wide
                    ? "(max-width: 620px) 100vw, (max-width: 1024px) 100vw, 66vw"
                    : "(max-width: 620px) 100vw, (max-width: 1024px) 50vw, 33vw"
                }
              />
            )}
            <div className={styles.meta}>
              <span className={styles.projectTitle}>{project.title}</span>
            </div>
          </Link>
        );
      })}
    </div>
    <div ref={veilRef} className={styles.navVeil} aria-hidden="true" />
    </>
  );
}

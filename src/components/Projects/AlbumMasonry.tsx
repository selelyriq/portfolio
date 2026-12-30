"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef } from "react";
import type { Project } from "@/types";
import { getImageUrl } from "@/utils/imageLoader";
import { computeRowSpan, isWideCover } from "./albumLayout";
import styles from "./projectsCatalog.module.css";

// Fallback gap if the computed style can't be read; keep in sync with .grid gap.
const FALLBACK_GAP = 22;

export default function AlbumMasonry({ projects }: { projects: Project[] }) {
  const gridRef = useRef<HTMLDivElement>(null);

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
    <div className={styles.grid} ref={gridRef}>
      {projects.map((project) => {
        const cover = project.images[0];
        const ratio = cover ? cover.width / cover.height : 1;
        const wide = isWideCover(project);
        return (
          <Link
            key={project.id}
            href={`/album/${project.id}`}
            className={wide ? `${styles.card} ${styles.wide}` : styles.card}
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
  );
}

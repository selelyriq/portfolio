"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef } from "react";
import type { Project } from "@/types";
import { getImageUrl } from "@/utils/imageLoader";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { albumCuration } from "@/data/albumCuration";
import { buildAlbumRhythm } from "./albumRhythm";
import styles from "./cinematicAlbum.module.css";

// Intro reveal timing — mirrors the landing cutscene and the transition spike.
const HOLD_ON_BLACK = 400; // ms held black before the name appears
const TITLE_FADE = 1200; // ms (also set in CSS)
const GLOW_DELAY = 1150; // ms after the name before the colour blooms in

export default function CinematicAlbum({ project }: { project: Project }) {
  const reduceMotion = usePrefersReducedMotion();
  const viewerRef = useRef<HTMLDivElement>(null);
  const introRef = useRef<HTMLElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const cueRef = useRef<HTMLSpanElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);

  const blocks = buildAlbumRhythm(project, albumCuration);
  const firstImage = project.images[0];

  // Opening: the page is black, then the album name fades in, then its colour
  // blooms up from the bottom. Reduced motion shows everything at once.
  useEffect(() => {
    const viewer = viewerRef.current;
    const title = titleRef.current;
    const glow = glowRef.current;
    const cue = cueRef.current;
    if (!viewer || !title || !glow || !cue) return;

    if (reduceMotion) {
      viewer.classList.remove(styles.locked);
      title.classList.add(styles.in);
      glow.classList.add(styles.in);
      cue.classList.add(styles.in);
      return;
    }

    const t1 = window.setTimeout(() => title.classList.add(styles.in), HOLD_ON_BLACK);
    const t2 = window.setTimeout(
      () => glow.classList.add(styles.in),
      HOLD_ON_BLACK + GLOW_DELAY
    );
    const t3 = window.setTimeout(
      () => cue.classList.add(styles.in),
      HOLD_ON_BLACK + TITLE_FADE * 0.7
    );
    // Release the scroll lock once the colour has begun to bloom in, so the
    // opening plays on black instead of being scrollable before it loads.
    const t4 = window.setTimeout(
      () => viewer.classList.remove(styles.locked),
      HOLD_ON_BLACK + GLOW_DELAY
    );
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
    };
  }, [reduceMotion]);

  // The name (and cue) fade OUT as you scroll off the intro into the first image.
  useEffect(() => {
    const viewer = viewerRef.current;
    const title = titleRef.current;
    const cue = cueRef.current;
    const intro = introRef.current;
    if (!viewer || !title || !cue || !intro || reduceMotion) return;

    let raf = 0;
    const apply = () => {
      raf = 0;
      const h = intro.clientHeight || 1;
      if (viewer.scrollTop <= 0) {
        title.style.opacity = "";
        cue.style.opacity = "";
        return;
      }
      const p = Math.min(viewer.scrollTop / (h * 0.55), 1);
      title.style.opacity = String(1 - p);
      cue.style.opacity = String(Math.max(0, 1 - p * 2));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(apply);
    };
    viewer.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      viewer.removeEventListener("scroll", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [reduceMotion]);

  return (
    <div className={`${styles.viewer} ${styles.locked}`} ref={viewerRef}>
      {/* One continuous glow spanning the title card AND the first image, so the
          title flows straight into the first photo with no section seam. It's a
          direct child of the scroller (not inside a section) so nothing clips it,
          and it scrolls away once you're past the opening. */}
      {firstImage && (
        <div className={styles.openingBackdrop} ref={glowRef} aria-hidden="true">
          <Image
            src={getImageUrl(firstImage.src)}
            alt=""
            fill
            sizes="15vw"
            className={styles.glowImg}
            priority
          />
        </div>
      )}
      {/* Intro / title card — also the catalog→album transition's opening screen. */}
      <section className={styles.intro} ref={introRef}>
        <h1 className={styles.title} ref={titleRef}>
          {project.title}
        </h1>
        <span className={styles.cue} ref={cueRef}>
          <span className={styles.cueArrow} aria-hidden="true">
            &rsaquo;
          </span>
        </span>
      </section>

      {blocks.map((block, i) =>
        block.type === "solo" ? (
          <section className={styles.solo} key={i}>
            {/* The first solo's glow is supplied by the shared opening backdrop. */}
            {i !== 0 && (
              <div className={styles.soloGlow} aria-hidden="true">
                <Image
                  src={getImageUrl(block.image.src)}
                  alt=""
                  fill
                  sizes="15vw"
                  className={styles.glowImg}
                  loading={i < 2 ? "eager" : "lazy"}
                />
              </div>
            )}
            <Image
              src={getImageUrl(block.image.src)}
              alt={block.image.alt || ""}
              width={block.image.width}
              height={block.image.height}
              className={styles.soloMain}
              sizes="86vw"
              loading={i < 2 ? "eager" : "lazy"}
            />
          </section>
        ) : (
          <section
            className={`${styles.cluster} ${
              block.images.length === 3 ? styles.trio : styles.duo
            }`}
            key={i}
          >
            {/* A whisper of ambient wash keeps the valley calm but not flat. */}
            <div className={styles.clusterGlow} aria-hidden="true">
              <Image
                src={getImageUrl(block.images[0].src)}
                alt=""
                fill
                sizes="15vw"
                className={styles.glowImg}
                loading="lazy"
              />
            </div>
            <div className={styles.row}>
              {block.images.map((img) => (
                <Image
                  key={img.id}
                  src={getImageUrl(img.src)}
                  alt={img.alt || ""}
                  width={img.width}
                  height={img.height}
                  className={styles.clusterImg}
                  sizes="(max-width: 760px) 92vw, 40vw"
                  loading="lazy"
                />
              ))}
            </div>
          </section>
        )
      )}

      {/* Quiet end beat. */}
      <section className={styles.end}>
        <Link href="/#albums" className={styles.endLink}>
          ← Albums
        </Link>
      </section>
    </div>
  );
}

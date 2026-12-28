"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { galleryFeed } from "@/data/galleryFeed";
import { getImageUrl } from "@/utils/imageLoader";
import ImageLightbox from "./ImageLightbox";
import styles from "./galleryReveal.module.css";

type FeedImage = (typeof galleryFeed)[number];

const BATCH_SIZE = 24;
// The first HERO_COUNT photos scroll-scrub from a centered 150%→100% zoom-out
// (driven by one scroll listener + CSS calc, see `.heroItem`). Everything after
// reveals with a pure-CSS scroll-driven fade so 354 images stay performant.
const HERO_COUNT = 24;

// How the per-tile resolve windows spread across the section's scroll progress.
const STAGGER_SPAN = 0.5; // resolve starts spread over the first half of progress
const RESOLVE_WINDOW = 0.26; // each tile settles over 26% of progress

// Fisher–Yates shuffle. Called only inside effects (never during render), so
// Math.random stays out of the render path.
function shuffled<T>(input: readonly T[]): T[] {
  const arr = input.slice();
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function altFor(image: FeedImage, index: number): string {
  return image.alt || `Gallery photograph ${index + 1}`;
}

// Scroll-scrubbed hero tile. The section exposes its scroll progress as the CSS
// var `--p` (0→1); each tile maps that through its own window (`--s` start,
// `--w` width) into the zoom/blur/opacity entirely in CSS — no JS per tile, no
// framer. `order` (a per-load permutation) sets when in the sequence it resolves.
function HeroItem({ order, index, image, onClick }: {
  order: number;
  index: number;
  image: FeedImage;
  onClick: () => void;
}) {
  const start = HERO_COUNT > 1 ? (order / (HERO_COUNT - 1)) * STAGGER_SPAN : 0;
  return (
    <button
      type="button"
      className={`${styles.item} ${styles.heroItem}`}
      onClick={onClick}
      style={{ "--s": start, "--w": RESOLVE_WINDOW } as React.CSSProperties}
      aria-label={`View photograph ${index + 1}`}
    >
      <div className={styles.heroInner}>
        <Image
          src={getImageUrl(image.src)}
          alt={altFor(image, index)}
          width={image.width}
          height={image.height}
          className={styles.image}
          loading={index < 6 ? "eager" : "lazy"}
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
        />
      </div>
    </button>
  );
}

// Lazy-loaded tail tile. Reveal is pure CSS (scroll-driven `view()` timeline,
// see `.reveal`) — no JS, no IntersectionObserver per tile.
function TailItem({ index, image, onClick }: {
  index: number;
  image: FeedImage;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className={`${styles.item} ${styles.reveal}`}
      onClick={onClick}
      aria-label={`View photograph ${index + 1}`}
    >
      <Image
        src={getImageUrl(image.src)}
        alt={altFor(image, index)}
        width={image.width}
        height={image.height}
        className={styles.image}
        loading="lazy"
        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
      />
    </button>
  );
}

export default function GalleryReveal() {
  const [count, setCount] = useState(BATCH_SIZE);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  // Both the photo arrangement and the resolve sequence are randomized per load.
  // Initialized deterministically for SSR (so hydration matches), then shuffled
  // client-only in an effect below. Shuffling is cheap — no perf cost.
  const [images, setImages] = useState<FeedImage[]>(() => galleryFeed.slice());
  const [resolveOrder, setResolveOrder] = useState<number[]>(() =>
    Array.from({ length: HERO_COUNT }, (_, i) => i)
  );
  const sectionRef = useRef<HTMLElement>(null);
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  const visible = images.slice(0, count);
  const hasMore = count < images.length;

  // Shuffle once on mount (deferred a frame so the state update isn't synchronous
  // in the effect body and Math.random stays off the render path).
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      setImages(shuffled(galleryFeed));
      setResolveOrder(shuffled(Array.from({ length: HERO_COUNT }, (_, i) => i)));
    });
    return () => cancelAnimationFrame(id);
  }, []);

  // One passive, rAF-throttled scroll listener publishes the section's progress
  // (0 when its top hits the viewport bottom, 1 at the viewport center) as the
  // CSS var `--p`. Every hero tile reads it — one listener for the whole grid.
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const vh = window.innerHeight || 1;
      const top = section.getBoundingClientRect().top;
      const p = (vh - top) / (vh / 2);
      section.style.setProperty("--p", String(Math.min(Math.max(p, 0), 1)));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  const loadMore = useCallback(() => {
    setCount((prev) => Math.min(prev + BATCH_SIZE, galleryFeed.length));
  }, []);

  useEffect(() => {
    if (!hasMore) return;
    const sentinel = sentinelRef.current;
    if (!sentinel) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          loadMore();
        }
      },
      { rootMargin: "600px" }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasMore, loadMore]);

  const handleClose = () => setSelectedIndex(null);

  const handleNext = () => {
    setSelectedIndex((prev) =>
      prev === null ? null : (prev + 1) % visible.length
    );
  };

  const handlePrev = () => {
    setSelectedIndex((prev) =>
      prev === null ? null : (prev - 1 + visible.length) % visible.length
    );
  };

  return (
    <section id="gallery-section" ref={sectionRef} className={styles.section}>
      <header className={styles.header}>
        <h2 className={styles.title}>Gallery</h2>
        <p className={styles.subtitle}>{galleryFeed.length} PHOTOGRAPHS</p>
      </header>

      <div className={styles.masonry}>
        {visible.map((image, index) =>
          index < HERO_COUNT ? (
            <HeroItem
              key={image.id}
              order={resolveOrder[index]}
              index={index}
              image={image}
              onClick={() => setSelectedIndex(index)}
            />
          ) : (
            <TailItem
              key={image.id}
              index={index}
              image={image}
              onClick={() => setSelectedIndex(index)}
            />
          )
        )}
      </div>

      {hasMore && (
        <div ref={sentinelRef} className={styles.sentinel}>
          <span className={styles.spinner} aria-hidden="true" />
          <span className={styles.loadingText}>Loading…</span>
        </div>
      )}

      <ImageLightbox
        isOpen={selectedIndex !== null}
        image={selectedIndex !== null ? visible[selectedIndex] : null}
        onClose={handleClose}
        onNext={handleNext}
        onPrev={handlePrev}
        disablePrev={selectedIndex === 0}
        currentIndex={selectedIndex ?? 0}
        totalImages={visible.length}
      />
    </section>
  );
}

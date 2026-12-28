"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import {
  motion,
  useScroll,
  useTransform,
  useMotionTemplate,
  type MotionValue,
} from "framer-motion";
import { galleryFeed } from "@/data/galleryFeed";
import { getImageUrl } from "@/utils/imageLoader";
import ImageLightbox from "./ImageLightbox";
import styles from "./galleryReveal.module.css";

type FeedImage = (typeof galleryFeed)[number];

const BATCH_SIZE = 24;
// The first HERO_COUNT photos are scroll-scrubbed from scattered → resolved as
// the section enters the viewport. Everything after reveals with a cheap
// one-shot fade/scale-up so 354 images stay performant.
const HERO_COUNT = 24;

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

// Entrance: a centered zoom-out (START_SCALE → 1) clipped inside each tile, with
// the blur easing out. No pan, no rotation — the image settles onto its final
// spot while shrinking from 150% to 100%.
const START_SCALE = 1.5;
const START_BLUR = 10; // px
// How the per-item resolve windows are spread across scroll progress.
const STAGGER_SPAN = 0.6; // resolve starts spread over the first 60% of progress
const RESOLVE_WINDOW = 0.42; // each tile takes 42% of progress to settle

const EASE = [0.4, 0, 0.2, 1] as const;

function altFor(image: FeedImage, index: number): string {
  return image.alt || `Gallery photograph ${index + 1}`;
}

// Reduced-motion as an external store — hydration-safe (server snapshot is
// false) and avoids setState-in-effect.
const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";
function subscribeReducedMotion(onChange: () => void): () => void {
  const mq = window.matchMedia(REDUCED_MOTION_QUERY);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}
function getReducedMotion(): boolean {
  return window.matchMedia(REDUCED_MOTION_QUERY).matches;
}
function getReducedMotionServer(): boolean {
  return false;
}

interface HeroItemProps {
  progress: MotionValue<number>;
  order: number;
  index: number;
  image: FeedImage;
  reduced: boolean;
  onClick: () => void;
}

// Scroll-scrubbed hero tile. One shared scrollYProgress drives every hero item's
// derived transforms (cheap), so there's a single scroll subscription overall.
// `order` (a per-load permutation) sets when in the sequence this tile resolves.
// Opacity rides the tile; the scale/blur ride an inner wrapper the tile clips,
// so the 150%→100% zoom stays contained and centered on the final slot.
function HeroItem({ progress, order, index, image, reduced, onClick }: HeroItemProps) {
  const start = HERO_COUNT > 1 ? (order / (HERO_COUNT - 1)) * STAGGER_SPAN : 0;
  const end = Math.min(start + RESOLVE_WINDOW, 1);
  const range: [number, number] = [start, end];

  const opacity = useTransform(progress, range, [0, 1]);
  const scale = useTransform(progress, range, [START_SCALE, 1]);
  const blurPx = useTransform(progress, range, [START_BLUR, 0]);
  const filter = useMotionTemplate`blur(${blurPx}px)`;

  return (
    <motion.button
      type="button"
      className={`${styles.item} ${styles.heroItem}`}
      onClick={onClick}
      style={reduced ? undefined : { opacity }}
      aria-label={`View photograph ${index + 1}`}
    >
      <motion.div
        className={styles.heroInner}
        style={reduced ? undefined : { scale, filter }}
      >
        <Image
          src={getImageUrl(image.src)}
          alt={altFor(image, index)}
          width={image.width}
          height={image.height}
          className={styles.image}
          loading={index < 6 ? "eager" : "lazy"}
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
        />
      </motion.div>
    </motion.button>
  );
}

interface TailItemProps {
  index: number;
  image: FeedImage;
  reduced: boolean;
  onClick: () => void;
}

// Lazy-loaded tail tile with a one-shot reveal (no scroll subscription).
function TailItem({ index, image, reduced, onClick }: TailItemProps) {
  return (
    <motion.button
      type="button"
      className={styles.item}
      onClick={onClick}
      initial={reduced ? false : { opacity: 0, y: 24, scale: 0.96 }}
      whileInView={reduced ? undefined : { opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, margin: "0px 0px -10% 0px" }}
      transition={{ duration: 0.6, ease: EASE }}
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
    </motion.button>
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
  const reduced = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotion,
    getReducedMotionServer
  );
  const sectionRef = useRef<HTMLElement>(null);
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start end", "start start"],
  });

  const visible = images.slice(0, count);
  const hasMore = count < images.length;

  useEffect(() => {
    // Defer the shuffle one frame so the state update isn't synchronous in the
    // effect body and Math.random stays off the render path. The section is
    // below the fold, so the reorder is imperceptible.
    const id = requestAnimationFrame(() => {
      setImages(shuffled(galleryFeed));
      setResolveOrder(shuffled(Array.from({ length: HERO_COUNT }, (_, i) => i)));
    });
    return () => cancelAnimationFrame(id);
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
              progress={scrollYProgress}
              order={resolveOrder[index]}
              index={index}
              image={image}
              reduced={reduced}
              onClick={() => setSelectedIndex(index)}
            />
          ) : (
            <TailItem
              key={image.id}
              index={index}
              image={image}
              reduced={reduced}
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

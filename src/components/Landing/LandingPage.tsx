"use client";

import { useState, useEffect, useRef } from "react";
import { landingImages } from "@/data/landingImages";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import ParticleField from "./ParticleField";
import styles from "./landingPage.module.css";

const gridCells = Array.from({ length: 20 }, (_, i) => ({ id: `cell-${i}` }));

const imgSrc = (src: string) => `/images/${src}`;
const blurSrc = (src: string) => `/images/landing-blur/${src.split('/').pop()}`;

// Material-standard easing for soft, symmetric fades.
const EASE = "cubic-bezier(0.4, 0, 0.2, 1)";
const FADE_IN_DURATION = 2;
const FADE_OUT_DURATION = 1.2;
const MIN_HOLD = 3500;
const MAX_HOLD = 7000;
// On first load each cell waits a random slice of this window before fading in,
// so photos arrive at varied times instead of all at once.
const ENTER_STAGGER = 2200; // ms

// Module-level — tracks srcs currently on screen across all cells
const displayedSrcs = new Set<string>();

function getRandomExcluding(excludeSrcs: Set<string>): string {
  const available = landingImages.filter(img => !excludeSrcs.has(img.src));
  const pool = available.length > 0 ? available : landingImages;
  return pool[Math.floor(Math.random() * pool.length)].src;
}

function pickInitial(count: number): string[] {
  const used = new Set<string>();
  const result: string[] = [];
  for (let i = 0; i < count; i++) {
    const src = getRandomExcluding(used);
    used.add(src);
    result.push(src);
  }
  return result;
}

type Phase = 'in' | 'out';

interface CyclingCellProps {
  initialSrc: string;
  wrapperClassName: string;
  imgClassName: string;
  resolveSrc: (src: string) => string;
  maxOpacity: number;
  ready: boolean;
  reduceMotion: boolean;
}

function CyclingCell({ initialSrc, wrapperClassName, imgClassName, resolveSrc, maxOpacity, ready, reduceMotion }: CyclingCellProps) {
  const [src, setSrc] = useState(initialSrc);
  const [phase, setPhase] = useState<Phase>('in');
  // Gates this cell's very first fade-in. Once the images are preloaded, each
  // cell waits a random slice of ENTER_STAGGER before starting, so the grid
  // populates at varied times rather than all at once.
  const [started, setStarted] = useState(false);
  const currentSrcRef = useRef(initialSrc);

  useEffect(() => {
    displayedSrcs.add(initialSrc);
    currentSrcRef.current = initialSrc;
    return () => {
      displayedSrcs.delete(currentSrcRef.current);
    };
  }, [initialSrc]);

  useEffect(() => {
    if (!ready || started) return;
    // Reduced motion: appear immediately, no staggered entry.
    const delay = reduceMotion ? 0 : Math.random() * ENTER_STAGGER;
    const t = setTimeout(() => setStarted(true), delay);
    return () => clearTimeout(t);
  }, [ready, started, reduceMotion]);

  // Timer-driven fade cycle (durations are known, so no reliance on
  // transition/animation events). `in`: finish fade-in, hold, then fade out.
  // `out`: finish fade-out, swap to a fresh non-displayed src, then fade in.
  useEffect(() => {
    // Reduced motion: hold the first image, never cross-fade to a new one.
    if (!started || reduceMotion) return;
    let timer: ReturnType<typeof setTimeout>;
    if (phase === 'in') {
      const hold = MIN_HOLD + Math.random() * (MAX_HOLD - MIN_HOLD);
      timer = setTimeout(() => setPhase('out'), FADE_IN_DURATION * 1000 + hold);
    } else {
      timer = setTimeout(() => {
        displayedSrcs.delete(currentSrcRef.current);
        const next = getRandomExcluding(displayedSrcs);
        displayedSrcs.add(next);
        currentSrcRef.current = next;
        setSrc(next);
        setPhase('in');
      }, FADE_OUT_DURATION * 1000);
    }
    return () => clearTimeout(timer);
  }, [phase, started, reduceMotion]);

  const visible = started && phase === 'in';
  const duration = phase === 'in' ? FADE_IN_DURATION : FADE_OUT_DURATION;

  return (
    <div
      className={wrapperClassName}
      style={{
        opacity: visible ? maxOpacity : 0,
        transition: reduceMotion ? 'none' : `opacity ${duration}s ${EASE}`,
      }}
    >
      <img src={resolveSrc(src)} alt="" decoding="async" className={imgClassName} />
    </div>
  );
}

export default function LandingPage() {
  const reduceMotion = usePrefersReducedMotion();
  const [ready, setReady] = useState(false);
  const preloadRefs = useRef<HTMLImageElement[]>([]);
  // Deterministic initial values prevent SSR/client hydration mismatch.
  // Non-overlapping slices ensure no duplicate photos across layers on first render.
  // Randomized in useEffect (client-only) before ready=true makes images visible.
  const [mainInit, setMainInit] = useState<string[]>(() => landingImages.slice(0, 10).map(img => img.src));
  const [middleInit, setMiddleInit] = useState<string[]>(() => landingImages.slice(10, 14).map(img => img.src));
  const [blurInit, setBlurInit] = useState<string[]>(() => landingImages.slice(0, 10).map(img => img.src));

  // Scroll indicator visibility: fades in after a short delay on mount,
  // fades out once the landing section scrolls out of view.
  const landingRef = useRef<HTMLDivElement>(null);
  const [nameVisible, setNameVisible] = useState(false);
  const [arrowReady, setArrowReady] = useState(false);
  const [pastLanding, setPastLanding] = useState(false);

  // Intro "breath": the hero holds black with only the signature, then the
  // existing reveal is released once the hold has elapsed AND the priority
  // images are decoded — so the hold doubles as the preload window and the
  // reveal stays smooth. The signature simply appears in its resting spot and
  // stays put.
  const HOLD_MS = 1100;
  const [holdDone, setHoldDone] = useState(false);
  // Derived: the world is "released" once the black hold has elapsed AND the
  // priority images are decoded. Both flags only flip false->true and stay, so
  // this needs no state/effect of its own.
  const released = holdDone && ready;

  const arrowVisible = arrowReady && released && !pastLanding;
  const sigHidden = !nameVisible || pastLanding;

  useEffect(() => {
    const hold = reduceMotion ? 0 : HOLD_MS;
    const nameTimer = setTimeout(() => setNameVisible(true), 350);
    const holdTimer = setTimeout(() => setHoldDone(true), hold);
    const arrowTimer = setTimeout(() => setArrowReady(true), hold + 1200);
    return () => { clearTimeout(nameTimer); clearTimeout(holdTimer); clearTimeout(arrowTimer); };
  }, [reduceMotion]);

  useEffect(() => {
    const handleScroll = () => {
      setPastLanding(window.scrollY > window.innerHeight * 0.75);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Two-phase preload: gate cycling on the 24 initially-rendered images,
  // then background-load the rest of the pool with no gate.
  useEffect(() => {
    // Randomize here (client-only) so SSR initial values stay deterministic.
    // Pick main + middle from a single shared pool so no photo appears in both layers.
    const randomMainAndMiddle = pickInitial(14);
    const randomMain = randomMainAndMiddle.slice(0, 10);
    const randomMiddle = randomMainAndMiddle.slice(10, 14);
    const randomBlur = pickInitial(10); // blur layer is visually distinct (blurred), overlap fine
    setMainInit(randomMain);
    setMiddleInit(randomMiddle);
    setBlurInit(randomBlur);

    // The 24 URLs shown on screen immediately (main + middle use imgSrc, blur layer uses blurSrc)
    const priorityUrls = [
      ...randomMain.map(imgSrc),
      ...randomMiddle.map(imgSrc),
      ...randomBlur.map(blurSrc),
    ];
    const prioritySet = new Set(priorityUrls);

    let loaded = 0;
    let isReady = false;
    const onPriorityLoad = () => {
      if (!isReady && ++loaded >= priorityUrls.length) {
        isReady = true;
        setReady(true);
      }
    };

    // Phase 1 — gate ready on the 24 rendered images.
    // Keep refs to prevent iOS WebKit GC from collecting detached Image objects
    // before onload fires (a known Safari quirk that silently drops callbacks).
    const fallback = setTimeout(() => { if (!isReady) { isReady = true; setReady(true); } }, 4000);
    priorityUrls.forEach(url => {
      const img = new window.Image();
      preloadRefs.current.push(img);
      img.onload = img.onerror = onPriorityLoad;
      img.src = url;
    });

    // Phase 2 — fire-and-forget the rest of the pool into cache, no gate
    landingImages.forEach(img => {
      const mainUrl = imgSrc(img.src);
      const blurUrl = blurSrc(img.src);
      if (!prioritySet.has(mainUrl)) { new window.Image().src = mainUrl; }
      if (!prioritySet.has(blurUrl)) { new window.Image().src = blurUrl; }
    });

    return () => clearTimeout(fallback);
  }, []);

  const middleIndices = [1, 3, 5, 7];
  const blurIndices = [1, 3, 5, 7, 9, 11, 13, 15, 17, 19];

  return (
    <div className={styles.landing} ref={landingRef}>
      <ParticleField show={released} />

      {/* Name overlay — right side, vertically centered */}
      <div className={`${styles.nameOverlay}${sigHidden ? ` ${styles.nameOverlayHidden}` : ''}`}>
        <span className={styles.nameText}><span className={styles.nameCapL}>L</span>yriq Sele</span>
      </div>

      {/* Scroll indicator */}
      <div className={`${styles.scrollIndicator}${arrowVisible ? '' : ` ${styles.scrollIndicatorHidden}`}`}>
        <span className={styles.scrollArrow}>›</span>
      </div>

      {/* Layer group — single flex item so all three layers share the same origin */}
      <div className={styles.layerGroup}>
        {/* Small middle layer */}
        <div className={styles.gridMiddle}>
          {middleIndices.map((index, i) => (
            <div key={`middle-${gridCells[index].id}`} className={styles.cellMiddle} style={{ rotate: '45deg' }}>
              <CyclingCell
                key={middleInit[i]}
                initialSrc={middleInit[i]}
                wrapperClassName={styles.imageWrapperMiddle}
                imgClassName={styles.imageMiddle}
                resolveSrc={imgSrc}
                maxOpacity={1}
                ready={released}
                reduceMotion={reduceMotion}
              />
            </div>
          ))}
        </div>

        {/* Blurred glow layer */}
        <div className={styles.gridBlur}>
          {blurIndices.map((index, i) => (
            <div key={`blur-${gridCells[index].id}`} className={styles.cellBlur} style={{ rotate: '45deg' }}>
              <CyclingCell
                key={blurInit[i]}
                initialSrc={blurInit[i]}
                wrapperClassName={styles.imageWrapperBlur}
                imgClassName={styles.imageBlur}
                resolveSrc={blurSrc}
                maxOpacity={0.55}
                ready={released}
                reduceMotion={reduceMotion}
              />
            </div>
          ))}
        </div>

        {/* Main grid */}
        <div className={styles.grid}>
          {gridCells.slice(0, 10).map((cell, i) => (
            <div key={cell.id} className={styles.cell} style={{ rotate: '45deg' }}>
              <CyclingCell
                key={mainInit[i]}
                initialSrc={mainInit[i]}
                wrapperClassName={styles.imageWrapper}
                imgClassName={styles.image}
                resolveSrc={imgSrc}
                maxOpacity={1}
                ready={released}
                reduceMotion={reduceMotion}
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

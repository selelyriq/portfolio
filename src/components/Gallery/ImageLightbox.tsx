"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { getImageUrl } from "@/utils/imageLoader";
import styles from "./imageLightbox.module.css";

const EXIT_MS = 250;

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    !!window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

interface ImageLightboxProps {
  isOpen: boolean;
  image: {
    id: string;
    src: string;
    alt: string;
    width: number;
    height: number;
    projectId?: string;
  } | null;
  onClose: () => void;
  onNext: () => void;
  onPrev: () => void;
  disablePrev?: boolean;
  currentIndex?: number;
  totalImages?: number;
}

export default function ImageLightbox({
  isOpen,
  image,
  onClose,
  onNext,
  onPrev,
  disablePrev = false,
  currentIndex = 0,
  totalImages = 0,
}: ImageLightboxProps) {
  const router = useRouter();
  const touchStartX = useRef<number | null>(null);
  const lightboxRef = useRef<HTMLDivElement>(null);
  const prevFocusRef = useRef<HTMLElement | null>(null);
  const [closing, setClosing] = useState(false);

  // Exit animation: on a close request, play the fade-out, then tell the parent
  // to unmount. Reduced motion skips straight to close. Keeping the element
  // mounted for EXIT_MS is what makes the fade-out visible at all.
  const requestClose = useCallback(() => {
    if (prefersReducedMotion()) {
      onClose();
      return;
    }
    setClosing(true);
  }, [onClose]);

  useEffect(() => {
    if (!closing) return;
    const t = setTimeout(() => {
      setClosing(false);
      onClose();
    }, EXIT_MS);
    return () => clearTimeout(t);
  }, [closing, onClose]);

  // Keyboard: Esc closes, arrows navigate. Also lock body scroll while open.
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") requestClose();
      else if (e.key === "ArrowRight") onNext();
      else if (e.key === "ArrowLeft" && !disablePrev) onPrev();
    };
    window.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen, requestClose, onNext, onPrev, disablePrev]);

  // Focus management: move focus into the dialog on open, restore it on close.
  useEffect(() => {
    if (!isOpen) return;
    prevFocusRef.current = document.activeElement as HTMLElement | null;
    lightboxRef.current?.focus();
    return () => prevFocusRef.current?.focus?.();
  }, [isOpen]);

  if (!isOpen || !image) return null;

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const delta = touchStartX.current - (e.changedTouches[0]?.clientX ?? 0);
    if (Math.abs(delta) > 50) {
      if (delta > 0) onNext();
      else if (!disablePrev) onPrev();
    }
    touchStartX.current = null;
  };

  const handleImageClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (image.projectId) {
      onClose();
      router.push(`/album/${image.projectId}`);
    }
  };

  // Close only when the click lands on the overlay itself (the empty area),
  // never when it bubbles up from the content/buttons inside it.
  const handleOverlayClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) requestClose();
  };

  return (
    <>
      {/* Backdrop — purely visual (blur + dark tint). Not interactive. */}
      <div className={`${styles.backdrop}${closing ? ` ${styles.backdropClosing}` : ""}`} />

      {/* Lightbox — the top interactive overlay. Clicking its empty area closes;
          clicks on the content/buttons are handled by those elements. */}
      <div
        ref={lightboxRef}
        className={`${styles.lightbox}${closing ? ` ${styles.lightboxClosing}` : ""}`}
        onClick={handleOverlayClick}
        role="dialog"
        aria-modal="true"
        aria-label="Image viewer"
        tabIndex={-1}
      >
        <div
          className={styles.contentRow}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          <button
            className={styles.navButton}
            onClick={(e) => {
              e.stopPropagation();
              onPrev();
            }}
            disabled={disablePrev}
            aria-label="Previous image"
          >
            ‹
          </button>

          <div
            className={styles.imageContainer}
            onClick={handleImageClick}
            style={image.projectId ? { cursor: "pointer" } : undefined}
            title={image.projectId ? "Click to view album" : undefined}
          >
            <Image
              src={getImageUrl(image.src)}
              alt={image.alt}
              width={image.width}
              height={image.height}
              priority
              className={styles.image}
              sizes="90vw"
            />
          </div>

          <button
            className={styles.navButton}
            onClick={(e) => {
              e.stopPropagation();
              onNext();
            }}
            aria-label="Next image"
          >
            ›
          </button>
        </div>

        {totalImages > 0 && (
          <div className={styles.counter}>
            {currentIndex + 1} / {totalImages}
          </div>
        )}
      </div>
    </>
  );
}

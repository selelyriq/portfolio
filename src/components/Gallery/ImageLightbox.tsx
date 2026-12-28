"use client";

import { useRef } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { getImageUrl } from "@/utils/imageLoader";
import styles from "./imageLightbox.module.css";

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
    if (e.target === e.currentTarget) onClose();
  };

  return (
    <>
      {/* Backdrop — purely visual (blur + dark tint). Not interactive. */}
      <div className={styles.backdrop} />

      {/* Lightbox — the top interactive overlay. Clicking its empty area closes;
          clicks on the content/buttons are handled by those elements. */}
      <div className={styles.lightbox} onClick={handleOverlayClick}>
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

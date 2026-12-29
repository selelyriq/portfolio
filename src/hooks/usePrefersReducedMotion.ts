import { useSyncExternalStore } from "react";

const QUERY = "(prefers-reduced-motion: reduce)";

function subscribe(callback: () => void): () => void {
  if (typeof window === "undefined" || !window.matchMedia) return () => {};
  const mql = window.matchMedia(QUERY);
  mql.addEventListener("change", callback);
  return () => mql.removeEventListener("change", callback);
}

function getSnapshot(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia(QUERY).matches;
}

// Server (and the first client render, before hydration) assumes motion is
// allowed, so SSR output stays deterministic and matches hydration.
function getServerSnapshot(): boolean {
  return false;
}

/**
 * Reactive read of the user's `prefers-reduced-motion` setting. Uses
 * useSyncExternalStore so reads stay out of the render path and the value
 * updates live if the OS setting changes mid-session.
 */
export function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

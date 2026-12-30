"use client";

import { useEffect, useState } from "react";
import styles from "./particleField.module.css";

interface Particle {
  id: number;
  left: number;
  top: number;
  delay: number;
  duration: number;
  size: number;
  opacity: number;
}

function makeParticles(): Particle[] {
  return Array.from({ length: 39 }, (_, i) => ({
    id: i,
    left: Math.random() * 100,
    top: Math.random() * 100,
    delay: Math.random() * 2,
    duration: Math.random() * 8 + 6, // 6-14s
    size: Math.random() * 4 + 2, // 2-6px
    opacity: Math.random() * 0.5 + 0.5, // 0.5-1.0
  }));
}

export default function ParticleField({ show = true }: { show?: boolean }) {
  // Generated client-only (deferred a frame) so Math.random stays off the render
  // path and SSR output is deterministic (empty).
  const [particles, setParticles] = useState<Particle[]>([]);
  useEffect(() => {
    const id = requestAnimationFrame(() => setParticles(makeParticles()));
    return () => cancelAnimationFrame(id);
  }, []);

  return (
    <div className={styles.particleField} style={{ opacity: show ? 1 : 0, transition: 'opacity 1.8s ease' }}>
      {particles.map((p) => (
        <div
          key={p.id}
          className={styles.particle}
          style={
            {
              left: `${p.left}%`,
              top: `${p.top}%`,
              width: p.size,
              height: p.size,
              "--op": p.opacity,
              animationDuration: `${p.duration}s`,
              animationDelay: `${p.delay}s`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}

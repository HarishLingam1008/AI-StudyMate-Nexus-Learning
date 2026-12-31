import { useEffect, useRef } from 'react';

/**
 * Lightweight desktop-only 3D tilt hook that writes CSS custom properties
 * directly to the element ref to avoid React re-renders.
 */
export function useTilt3D<T extends HTMLElement>(maxDeg = 3.5) {
  const ref = useRef<T | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof window === 'undefined') return;

    const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!canHover || reduced) return;

    let rafId = 0;

    const handleMove = (e: MouseEvent) => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        const rect = el.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const x = (e.clientX - rect.left) / rect.width;
        const y = (e.clientY - rect.top) / rect.height;
        const rotateY = (x - 0.5) * 2 * maxDeg;
        const rotateX = (0.5 - y) * 2 * maxDeg;
        el.style.setProperty('--tilt-rx', `${rotateX.toFixed(2)}deg`);
        el.style.setProperty('--tilt-ry', `${rotateY.toFixed(2)}deg`);
        el.style.setProperty('--tilt-scale', '1.006');
      });
    };

    const handleLeave = () => {
      cancelAnimationFrame(rafId);
      el.style.setProperty('--tilt-rx', '0deg');
      el.style.setProperty('--tilt-ry', '0deg');
      el.style.setProperty('--tilt-scale', '1');
    };

    el.addEventListener('mousemove', handleMove, { passive: true });
    el.addEventListener('mouseleave', handleLeave, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      el.removeEventListener('mousemove', handleMove);
      el.removeEventListener('mouseleave', handleLeave);
    };
  }, [maxDeg]);

  return ref;
}

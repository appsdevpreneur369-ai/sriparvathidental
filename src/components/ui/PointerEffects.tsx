'use client';
import { useEffect } from 'react';

/**
 * One delegated pointer listener for the whole site:
 *   [data-spotlight] → --mx / --my (px) follow the cursor, used by the .spotlight glow;
 *   [data-tilt]      → --rx / --ry (deg) tip the element gently towards the cursor (.tilt).
 * Only for a precise hovering pointer, and never with "reduce motion". Touch devices are untouched.
 */
export function PointerEffects() {
  useEffect(() => {
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let tilted: HTMLElement | null = null;
    let frame = 0;
    let last: PointerEvent | null = null;

    const reset = () => {
      tilted?.style.removeProperty('--rx');
      tilted?.style.removeProperty('--ry');
      tilted = null;
    };
    const apply = () => {
      frame = 0;
      const e = last;
      if (!e || !(e.target instanceof Element)) return;
      const spot = e.target.closest<HTMLElement>('[data-spotlight]');
      if (spot) {
        const r = spot.getBoundingClientRect();
        spot.style.setProperty('--mx', `${e.clientX - r.left}px`);
        spot.style.setProperty('--my', `${e.clientY - r.top}px`);
      }
      const tilt = e.target.closest<HTMLElement>('[data-tilt]');
      if (tilt !== tilted) reset();
      if (tilt) {
        tilted = tilt;
        const r = tilt.getBoundingClientRect();
        const max = Number(tilt.dataset.tilt) || 5;
        tilt.style.setProperty('--ry', `${(((e.clientX - r.left) / r.width - 0.5) * max).toFixed(2)}deg`);
        tilt.style.setProperty('--rx', `${((0.5 - (e.clientY - r.top) / r.height) * max).toFixed(2)}deg`);
      }
    };
    const onMove = (e: PointerEvent) => {
      last = e;
      if (!frame) frame = requestAnimationFrame(apply);
    };
    document.addEventListener('pointermove', onMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', reset);
    return () => {
      document.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('pointerleave', reset);
      cancelAnimationFrame(frame);
    };
  }, []);
  return null;
}

'use client';
import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/cn';
import { Icon } from './Icon';

/** Thin reading-progress bar at the very top, plus a "back to top" button once the visitor is well down the page. */
export function ScrollProgress() {
  const bar = useRef<HTMLDivElement>(null);
  const [far, setFar] = useState(false);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (bar.current) bar.current.style.transform = `scaleX(${max > 0 ? Math.min(1, window.scrollY / max) : 0})`;
      setFar(window.scrollY > window.innerHeight * 1.5);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <>
      <div aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-0 z-[55] h-[3px]">
        <div ref={bar} className="h-full origin-left bg-gradient-to-r from-primary via-mint to-cta" style={{ transform: 'scaleX(0)' }} />
      </div>
      <button
        type="button"
        onClick={() => {
          window.scrollTo({ top: 0 });
          document.getElementById('main')?.focus({ preventScroll: true });
        }}
        aria-label="Back to top"
        tabIndex={far ? 0 : -1}
        aria-hidden={!far}
        className={cn(
          'fixed bottom-24 right-4 z-30 flex h-12 w-12 items-center justify-center rounded-full border border-border bg-surface text-primaryDeep shadow-lift transition-all duration-300 hover:-translate-y-1 hover:bg-tint md:bottom-6 md:right-6',
          far ? 'opacity-100' : 'pointer-events-none translate-y-4 opacity-0',
        )}
      >
        <Icon name="arrow-up" className="h-5 w-5" />
      </button>
    </>
  );
}

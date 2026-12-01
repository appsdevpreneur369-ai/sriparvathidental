'use client';
import { useEffect, useRef, useState } from 'react';
import { splitCount } from '@/lib/count';

/**
 * Counts a number up once when it scrolls into view ("4.8★", "7 days"). The server renders the final value, so
 * crawlers, no-JS visitors and "reduce motion" always see the real figure; times and words are left alone.
 */
export function CountUp({ value }: { value: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [text, setText] = useState(value);

  useEffect(() => {
    const parts = splitCount(value);
    const el = ref.current;
    if (!parts || !el || !('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let frame = 0;
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      io.disconnect();
      const started = performance.now();
      const step = (now: number) => {
        const t = Math.min(1, (now - started) / 1100);
        const eased = 1 - Math.pow(1 - t, 3);
        setText(t === 1 ? value : `${(parts.target * eased).toFixed(parts.decimals)}${parts.suffix}`);
        if (t < 1) frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    });
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(frame);
      setText(value);
    };
  }, [value]);

  return (
    <span ref={ref} className="tabular-nums">
      <span aria-hidden="true">{text}</span>
      <span className="sr-only">{value}</span>
    </span>
  );
}

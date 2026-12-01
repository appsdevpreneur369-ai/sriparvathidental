'use client';
import Image from 'next/image';
import { useEffect, useState } from 'react';
import { cn } from '@/lib/cn';
import { Icon } from '../ui/Icon';

export type Slide = { src: string; width: number; height: number; alt: string; label: string; objectPosition?: string };

const SLIDE_MS = 5500;

/**
 * The clinic's own photos, cross-fading with a slow zoom. Pauses on hover, keyboard focus and the pause button, and
 * never auto-advances with "reduce motion". Only the first photo is loaded up front; the others as their turn nears.
 */
export function HeroShowcase({ slides }: { slides: Slide[] }) {
  const [at, setAt] = useState(0);
  const [stopped, setStopped] = useState(false);
  const [held, setHeld] = useState(false);
  const [ready, setReady] = useState(false);
  const [still, setStill] = useState(false);
  const [seen, setSeen] = useState<number[]>([0]);
  const running = ready && !stopped && !held && !still && slides.length > 1;

  useEffect(() => {
    setStill(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    // Load the other photos after the page has settled.
    const go = () => setReady(true);
    if (document.readyState === 'complete') go();
    else {
      window.addEventListener('load', go, { once: true });
      return () => window.removeEventListener('load', go);
    }
  }, []);

  // Mount the photo on show and, once the page has loaded, the one after it.
  useEffect(() => {
    const want = ready ? [at, (at + 1) % slides.length] : [at];
    setSeen((have) => (want.every((i) => have.includes(i)) ? have : [...new Set([...have, ...want])]));
  }, [at, ready, slides.length]);

  useEffect(() => {
    if (!running) return;
    const t = window.setTimeout(() => setAt((i) => (i + 1) % slides.length), SLIDE_MS);
    return () => window.clearTimeout(t);
  }, [running, at, slides.length]);

  return (
    <div
      className="absolute inset-0"
      role="group"
      aria-roledescription="carousel"
      aria-label="Photos of our clinic"
      onPointerEnter={(e) => e.pointerType === 'mouse' && setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && setHeld(false)}
    >
      {slides.map((s, i) =>
        seen.includes(i) || i === at ? (
          <div key={s.src} className={cn('absolute inset-0 transition-opacity duration-1000', i === at ? 'opacity-100' : 'opacity-0')} aria-hidden={i !== at}>
            <Image
              src={s.src}
              alt={s.alt}
              fill
              priority={i === 0}
              sizes="(min-width:1024px) 560px, 100vw"
              className={cn('object-cover', i === at && !still && 'animate-kenburns')}
              style={{ objectPosition: s.objectPosition }}
            />
          </div>
        ) : null,
      )}
      <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-navy/85 to-transparent" />
      <div className="absolute inset-x-3 bottom-2 flex items-end gap-2 sm:inset-x-5 sm:bottom-3">
        <ul className="flex min-w-0 flex-1 gap-1.5">
          {slides.map((s, i) => (
            <li key={s.src} className="min-w-0 flex-1">
              <button type="button" onClick={() => setAt(i)} aria-current={i === at} aria-label={`Show photo: ${s.label}`} className="flex min-h-[52px] w-full min-w-[44px] flex-col justify-end gap-1.5 pb-2 text-left">
                <span className={cn('hidden truncate text-xs font-bold text-onDark sm:block', i !== at && 'opacity-70')}>{s.label}</span>
                <span className="block h-1 w-full overflow-hidden rounded-full bg-onDark/35">
                  <span
                    key={`${i === at}-${running}`}
                    className={cn('block h-full origin-left rounded-full bg-cta', i === at ? (running ? 'animate-progress' : '') : i < at ? '' : 'scale-x-0')}
                    style={i === at && running ? { animationDuration: `${SLIDE_MS}ms` } : undefined}
                  />
                </span>
              </button>
            </li>
          ))}
        </ul>
        {slides.length > 1 && !still && (
          <button type="button" onClick={() => setStopped((v) => !v)} aria-label={stopped ? 'Play photo slideshow' : 'Pause photo slideshow'} className="mb-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-onDark/15 text-onDark backdrop-blur hover:bg-onDark/30">
            <Icon name={stopped ? 'play' : 'pause'} className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
}

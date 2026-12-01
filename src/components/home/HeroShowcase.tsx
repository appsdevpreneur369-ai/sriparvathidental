'use client';
import Image from 'next/image';
import { useEffect, useState } from 'react';
import { cn } from '@/lib/cn';
import { Icon } from '../ui/Icon';

export type Slide = { src: string; width: number; height: number; alt: string; label: string; objectPosition?: string };

const SLIDE_MS = 6000;

/**
 * Full-width hero background: the clinic's own photos cross-fading with a slow zoom, under a veil that keeps the words
 * readable (clear photo band on phones, left-to-right on desktop). Pauses on hover, keyboard focus and the pause button,
 * and never auto-advances with "reduce motion". Only the first photo loads up front (it is the LCP image).
 * Render inside a `relative isolate overflow-hidden` section; the controls sit in the photo band / lower right.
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
    <>
      <div className="absolute inset-x-0 top-0 -z-20 h-[320px] overflow-hidden sm:h-[460px] lg:h-full">
        {slides.map((s, i) =>
          seen.includes(i) || i === at ? (
            <div key={s.src} className={cn('absolute inset-0 transition-opacity duration-1000', i === at ? 'opacity-100' : 'opacity-0')} aria-hidden={i !== at}>
              <Image
                src={s.src}
                alt={i === at ? s.alt : ''}
                fill
                priority={i === 0}
                fetchPriority={i === 0 ? 'high' : undefined}
                sizes="100vw"
                className={cn('object-cover', i === at && !still && 'animate-kenburns')}
                style={{ objectPosition: s.objectPosition }}
              />
            </div>
          ) : null,
        )}
        <div aria-hidden="true" className="hero-veil-mobile absolute inset-0 lg:hidden" />
        <div aria-hidden="true" className="hero-veil absolute inset-0 hidden lg:block" />
      </div>

      <div
        role="group"
        aria-roledescription="carousel"
        aria-label="Photos of our clinic"
        className="absolute inset-x-3 top-[250px] z-10 sm:inset-x-6 sm:top-[390px] lg:inset-x-auto lg:right-8 lg:top-auto lg:bottom-28 lg:w-[26rem] xl:right-[max(2rem,calc((100vw-78rem)/2+2rem))]"
        onPointerEnter={(e) => e.pointerType === 'mouse' && setHeld(true)}
        onPointerLeave={() => setHeld(false)}
        onFocus={() => setHeld(true)}
        onBlur={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && setHeld(false)}
      >
        <div className="flex items-end gap-2">
          <ul className="flex min-w-0 flex-1 gap-1.5">
            {slides.map((s, i) => (
              <li key={s.src} className="min-w-0 flex-1">
                <button type="button" onClick={() => setAt(i)} aria-current={i === at} aria-label={`Show photo: ${s.label}`} className="flex min-h-[52px] w-full min-w-[44px] flex-col justify-end gap-1.5 pb-2 text-left">
                  <span className={cn('hidden truncate text-xs font-bold text-onDark drop-shadow sm:block', i !== at && 'opacity-75')}>{s.label}</span>
                  <span className="block h-1 w-full overflow-hidden rounded-full bg-onDark/40">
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
            <button type="button" onClick={() => setStopped((v) => !v)} aria-label={stopped ? 'Play photo slideshow' : 'Pause photo slideshow'} className="mb-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-navy/50 text-onDark backdrop-blur hover:bg-navy/70">
              <Icon name={stopped ? 'play' : 'pause'} className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </>
  );
}

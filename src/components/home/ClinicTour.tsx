'use client';
import Image from 'next/image';
import Link from 'next/link';
import { useRef, useState, type KeyboardEvent } from 'react';
import { cn } from '@/lib/cn';
import { Icon } from '../ui/Icon';
import { Lightbox, type Photo } from '../ui/Lightbox';

export type TourStop = {
  id: string;
  label: string;
  title: string;
  text: string;
  photo: Photo;
  hotspots: { x: number; y: number; label: string; text: string }[];
};

/**
 * "Step inside" walk-through: pick a room, then tap the glowing dots (or their names) to learn what is in the photo.
 * The photo box keeps the picture's own shape, so the dots stay on their objects at every screen size.
 */
export function ClinicTour({ stops }: { stops: TourStop[] }) {
  const [at, setAt] = useState(0);
  const [spot, setSpot] = useState<number | null>(null);
  const [full, setFull] = useState<number | null>(null);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const stop = stops[at];
  const ratio = stop.photo.width / stop.photo.height;

  const go = (i: number, focus = false) => {
    const n = (i + stops.length) % stops.length;
    setAt(n);
    setSpot(null);
    const tab = tabs.current[n];
    if (focus) tab?.focus();
    // keep the chosen room visible in the scrolling tab row, without moving the page
    const row = tab?.parentElement;
    if (row && tab) row.scrollTo({ left: tab.offsetLeft - row.offsetLeft - (row.clientWidth - tab.clientWidth) / 2 });
  };
  const onTabKey = (e: KeyboardEvent) => {
    const keys: Record<string, number> = { ArrowRight: at + 1, ArrowLeft: at - 1, Home: 0, End: stops.length - 1 };
    if (!(e.key in keys)) return;
    e.preventDefault();
    go(keys[e.key], true);
  };
  const round = 'flex h-12 w-12 items-center justify-center rounded-full bg-onDark/15 text-onDark backdrop-blur transition hover:scale-110 hover:bg-cta hover:text-ctaInk';

  return (
    <div className="overflow-hidden rounded-[2rem] border border-onDark/10 bg-navySoft/70 shadow-lift">
      <div role="tablist" aria-label="Rooms in the clinic" className="no-scrollbar relative flex gap-2 overflow-x-auto border-b border-onDark/10 p-3 sm:justify-center">
        {stops.map((s, i) => (
          <button
            key={s.id}
            ref={(el) => {
              tabs.current[i] = el;
            }}
            type="button"
            role="tab"
            id={`tour-tab-${s.id}`}
            aria-selected={i === at}
            aria-controls="tour-panel"
            tabIndex={i === at ? 0 : -1}
            onClick={() => go(i)}
            onKeyDown={onTabKey}
            className={cn(
              'group flex min-h-[52px] shrink-0 items-center gap-2.5 rounded-full py-1.5 pl-1.5 pr-4 text-sm font-bold transition-all duration-300',
              i === at ? 'bg-cta text-ctaInk shadow-glow' : 'bg-onDark/10 text-onDark hover:bg-onDark/20',
            )}
          >
            <span className="relative h-10 w-10 overflow-hidden rounded-full">
              <Image src={s.photo.src} alt="" fill sizes="40px" className="object-cover transition-transform duration-500 group-hover:scale-125" style={{ objectPosition: s.photo.objectPosition }} />
            </span>
            {s.label}
          </button>
        ))}
      </div>

      <div id="tour-panel" role="tabpanel" aria-labelledby={`tour-tab-${stop.id}`} className="grid lg:grid-cols-[1.7fr_1fr]">
        <div className="relative flex items-center justify-center overflow-hidden bg-navy p-3 [--stage-h:360px] sm:[--stage-h:520px]">
          {/* soft backdrop from the same photo fills the space around upright pictures */}
          <Image key={`bg-${stop.id}`} src={stop.photo.src} alt="" fill sizes="64px" className="scale-125 object-cover opacity-35 blur-2xl" />
          <div className="relative flex min-h-[var(--stage-h)] w-full items-center justify-center">
            <div key={stop.id} className="relative motion-safe:animate-zoom-in" style={{ aspectRatio: String(ratio), width: `min(100%, calc(var(--stage-h) * ${ratio}))` }}>
              <Image src={stop.photo.src} alt={stop.photo.alt} fill sizes="(min-width:1024px) 62vw, 100vw" className="rounded-[1.25rem] object-cover" />
              {stop.hotspots.map((h, i) => (
                <button
                  key={h.label}
                  type="button"
                  className="hotspot"
                  style={{ left: `${h.x}%`, top: `${h.y}%`, animationDelay: `${i * 120}ms` }}
                  aria-pressed={spot === i}
                  aria-label={`${h.label}: ${h.text}`}
                  onClick={() => setSpot(spot === i ? null : i)}
                  onPointerEnter={(e) => e.pointerType === 'mouse' && setSpot(i)}
                >
                  <span className="hotspot-dot">{i + 1}</span>
                  {spot === i && (
                    <span aria-hidden="true" className={cn('hotspot-tip', h.x > 62 ? 'right-1/2' : h.x < 38 ? 'left-1/2' : 'left-1/2 -translate-x-1/2', h.y > 70 ? 'bottom-full' : 'top-full')}>
                      {h.label}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>
          <div className="absolute inset-x-4 bottom-4 flex items-center justify-between">
            <div className="flex gap-2">
              <button type="button" className={round} onClick={() => go(at - 1)} aria-label="Previous room">
                <Icon name="chevron-left" />
              </button>
              <button type="button" className={round} onClick={() => go(at + 1)} aria-label="Next room">
                <Icon name="chevron-right" />
              </button>
            </div>
            <button type="button" className={round} onClick={() => setFull(at)} aria-label={`View ${stop.label} photo full screen`} aria-haspopup="dialog">
              <Icon name="maximize" />
            </button>
          </div>
        </div>

        <div className="flex flex-col p-6 text-onDark sm:p-8">
          <div key={stop.id} className="motion-safe:animate-fade-up">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-mintOnDark">
              {at + 1} of {stops.length} · {stop.label}
            </p>
            <h3 className="mt-2 text-2xl !text-onDark">{stop.title}</h3>
            <p className="mt-2 text-onDarkMuted">{stop.text}</p>
          </div>
          <ul key={`list-${stop.id}`} className="mt-5 grid gap-2">
            {stop.hotspots.map((h, i) => (
              <li key={h.label} className="motion-safe:animate-fade-up" style={{ animationDelay: `${120 + i * 80}ms` }}>
                <button
                  type="button"
                  aria-pressed={spot === i}
                  onClick={() => setSpot(spot === i ? null : i)}
                  className={cn('flex w-full items-start gap-3 rounded-2xl border px-4 py-3 text-left transition-all duration-300 hover:translate-x-1', spot === i ? 'border-cta bg-onDark/15' : 'border-onDark/10 bg-onDark/5 hover:border-onDark/30')}
                >
                  <span aria-hidden="true" className={cn('mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold', spot === i ? 'bg-cta text-ctaInk' : 'bg-mint text-navy')}>
                    {i + 1}
                  </span>
                  <span>
                    <span className="block font-bold text-onDark">{h.label}</span>
                    <span className={cn('block text-sm text-onDarkMuted', spot !== i && 'sr-only')}>{h.text}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <Link href="/gallery" className="btn-dark-ghost mt-auto w-fit self-start max-lg:mt-6">
            All clinic photos <Icon name="arrow-right" className="h-4 w-4" />
          </Link>
        </div>
      </div>
      {full !== null && (
        <Lightbox
          photos={stops.map((s) => ({ ...s.photo, caption: s.label }))}
          index={full}
          onIndex={(i) => {
            setFull(i);
            go(i);
          }}
          onClose={() => setFull(null)}
        />
      )}
    </div>
  );
}

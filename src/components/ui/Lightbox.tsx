'use client';
import Image from 'next/image';
import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from './Icon';

export type Photo = { src: string; width: number; height: number; alt: string; caption: string; objectPosition?: string };

/**
 * Full-screen photo viewer: arrow keys / swipe / buttons to move, Esc to close, focus kept inside and returned to the
 * thumbnail that opened it. Rendered into <body> so no transformed parent can trap it.
 */
export function Lightbox({ photos, index, onIndex, onClose }: { photos: Photo[]; index: number; onIndex: (i: number) => void; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const touch = useRef<number | null>(null);
  const many = photos.length > 1;
  const move = (d: number) => onIndex((index + d + photos.length) % photos.length);
  const latest = useRef({ move, onClose });
  latest.current = { move, onClose };

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    ref.current?.querySelector<HTMLElement>('[data-autofocus]')?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') latest.current.onClose();
      else if (e.key === 'ArrowRight') latest.current.move(1);
      else if (e.key === 'ArrowLeft') latest.current.move(-1);
      else if (e.key === 'Tab' && ref.current) {
        const f = Array.from(ref.current.querySelectorAll<HTMLElement>('button'));
        const at = f.indexOf(document.activeElement as HTMLElement);
        e.preventDefault();
        f[(at + (e.shiftKey ? -1 : 1) + f.length) % f.length]?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener('keydown', onKey);
      opener?.focus?.();
    };
  }, []);

  const p = photos[index];
  const arrow = 'absolute top-1/2 z-10 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-onDark/15 text-onDark backdrop-blur transition hover:bg-onDark/30';
  return createPortal(
    <div
      ref={ref}
      role="dialog"
      aria-modal="true"
      aria-label="Photo viewer"
      className="on-dark fixed inset-0 z-[80] flex flex-col bg-navy/95 backdrop-blur-sm motion-safe:animate-fade-in"
      onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        const from = touch.current;
        touch.current = null;
        if (from === null || !many) return;
        const d = e.changedTouches[0].clientX - from;
        if (Math.abs(d) > 45) move(d < 0 ? 1 : -1);
      }}
    >
      <div className="flex items-center justify-between gap-4 px-4 py-3 text-onDark">
        <p className="text-sm font-semibold" aria-live="polite">
          {index + 1} / {photos.length}
        </p>
        <button type="button" onClick={onClose} data-autofocus aria-label="Close photo viewer" className="flex h-12 w-12 items-center justify-center rounded-full bg-onDark/15 hover:bg-onDark/30">
          <Icon name="x" />
        </button>
      </div>
      <div className="relative min-h-0 flex-1" onClick={onClose}>
        <Image key={p.src} src={p.src} alt={p.alt} fill sizes="100vw" className="object-contain px-2 motion-safe:animate-zoom-in sm:px-20" onClick={(e) => e.stopPropagation()} />
        {many && (
          <>
            <button type="button" aria-label="Previous photo" className={`${arrow} left-2 sm:left-4`} onClick={(e) => (e.stopPropagation(), move(-1))}>
              <Icon name="chevron-left" />
            </button>
            <button type="button" aria-label="Next photo" className={`${arrow} right-2 sm:right-4`} onClick={(e) => (e.stopPropagation(), move(1))}>
              <Icon name="chevron-right" />
            </button>
          </>
        )}
      </div>
      <p className="px-4 py-4 text-center font-heading text-lg text-onDark">{p.caption}</p>
    </div>,
    document.body,
  );
}

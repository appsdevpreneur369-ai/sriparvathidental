'use client';
import { useState } from 'react';
import { PhotoTile } from '@/components/gallery/PhotoTile';
import { Lightbox, type Photo } from '@/components/ui/Lightbox';
import { cn } from '@/lib/cn';

type Item = Photo & { category: string };

/** Filterable masonry photo grid with a full-screen viewer. Filters are real buttons with aria-pressed; photos render server-side. */
export function GalleryGrid({ items, categories }: { items: Item[]; categories: string[] }) {
  const [cat, setCat] = useState<string | null>(null);
  const [open, setOpen] = useState<number | null>(null);
  const shown = cat ? items.filter((i) => i.category === cat) : items;
  return (
    <>
      <div className="mb-8 flex flex-wrap gap-2" role="group" aria-label="Filter photos">
        {[null, ...categories].map((c) => (
          <button key={c ?? 'all'} type="button" aria-pressed={cat === c} onClick={() => setCat(c)} className={cn('chip', cat === c && '!border-navy !bg-navy !text-onDark')}>
            {c ?? 'All'}
            <span className={cn('rounded-full px-2 text-xs font-bold', cat === c ? 'bg-onDark/20' : 'bg-mintSoft text-primaryDeep')}>{c ? items.filter((i) => i.category === c).length : items.length}</span>
          </button>
        ))}
      </div>
      <p className="sr-only" aria-live="polite">
        {shown.length} photos shown
      </p>
      {/* keyed by filter so the tiles animate in again after each change */}
      <ul key={cat ?? 'all'} className="columns-1 gap-4 sm:columns-2 lg:columns-3">
        {shown.map((p, i) => (
          <li key={p.src} className="mb-4 break-inside-avoid motion-safe:animate-fade-up" style={{ animationDelay: `${Math.min(i, 8) * 60}ms` }}>
            <PhotoTile photo={p} onOpen={() => setOpen(i)} fill={false} className="block w-full" sizes="(min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw" />
          </li>
        ))}
      </ul>
      {open !== null && <Lightbox photos={shown} index={open} onIndex={setOpen} onClose={() => setOpen(null)} />}
    </>
  );
}

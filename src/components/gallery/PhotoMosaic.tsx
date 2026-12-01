'use client';
import { useState } from 'react';
import { cn } from '@/lib/cn';
import { Lightbox, type Photo } from '../ui/Lightbox';
import { PhotoTile } from './PhotoTile';

/** Home-page bento of clinic photos: first tile large, one tall, the rest square-ish. Every tile opens the viewer. */
export function PhotoMosaic({ photos }: { photos: Photo[] }) {
  const [open, setOpen] = useState<number | null>(null);
  const spans = ['col-span-2 row-span-2', 'row-span-2', '', '', 'col-span-2', 'col-span-2'];
  return (
    <>
      <ul className="grid grid-flow-dense auto-rows-[150px] grid-cols-2 gap-3 sm:auto-rows-[200px] sm:gap-4 lg:grid-cols-4">
        {photos.map((p, i) => (
          <li key={p.src} className={cn('reveal relative', spans[i % spans.length])} style={{ transitionDelay: `${(i % 4) * 70}ms` }}>
            <PhotoTile photo={p} onOpen={() => setOpen(i)} className="h-full w-full" sizes={spans[i % spans.length].includes('col-span-2') ? '(min-width:1024px) 50vw, 100vw' : '(min-width:1024px) 25vw, 50vw'} />
          </li>
        ))}
      </ul>
      {open !== null && <Lightbox photos={photos} index={open} onIndex={setOpen} onClose={() => setOpen(null)} />}
    </>
  );
}

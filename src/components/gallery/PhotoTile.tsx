import Image from 'next/image';
import { cn } from '@/lib/cn';
import { Icon } from '../ui/Icon';
import type { Photo } from '../ui/Lightbox';

/** A clinic photo that opens the viewer. Hover/focus: slow zoom, light sweep, caption slides up (always shown on touch). */
export function PhotoTile({ photo, onOpen, className, sizes, fill = true }: { photo: Photo; onOpen: () => void; className?: string; sizes: string; fill?: boolean }) {
  return (
    <button type="button" onClick={onOpen} aria-label={`View photo: ${photo.caption}`} aria-haspopup="dialog" className={cn('photo-tile group', className)} data-spotlight>
      {fill ? (
        <Image src={photo.src} alt={photo.alt} fill sizes={sizes} className="photo-tile-img object-cover" style={{ objectPosition: photo.objectPosition }} />
      ) : (
        <Image src={photo.src} alt={photo.alt} width={photo.width} height={photo.height} sizes={sizes} className="photo-tile-img h-auto w-full" />
      )}
      <span aria-hidden="true" className="photo-tile-veil" />
      <span aria-hidden="true" className="photo-tile-zoom">
        <Icon name="maximize" className="h-4 w-4" />
      </span>
      <span aria-hidden="true" className="photo-tile-caption">
        {photo.caption}
      </span>
    </button>
  );
}

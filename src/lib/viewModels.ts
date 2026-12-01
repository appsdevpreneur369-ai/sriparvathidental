// Content → the plain props the interactive (client) components need.
import 'server-only';
import { getCategory, getImage, siteRouting, siteTour, siteGallery } from './content';
import type { Photo } from '@/components/ui/Lightbox';
import type { Symptom } from '@/components/home/SymptomFinder';
import type { TourStop } from '@/components/home/ClinicTour';

export function photo(imageId: string, caption?: string): Photo {
  const i = getImage(imageId);
  return { src: i.src, width: i.width, height: i.height, alt: i.alt, objectPosition: i.objectPosition, caption: caption ?? i.alt };
}

/** Gallery photos by id, with their gallery captions. */
export const galleryPhotos = (ids: string[]) => ids.map((id) => photo(id, siteGallery.items.find((g) => g.image === id)?.caption));

export const tourStops = (): TourStop[] =>
  siteTour.stops.map((s) => ({ id: s.id, label: s.label, title: s.title, text: s.text, hotspots: s.hotspots, photo: photo(s.image, s.label) }));

export const symptoms = (): Symptom[] =>
  siteRouting.problems.map((p) => {
    const c = getCategory(p.category)!;
    const img = getImage(c.image);
    return {
      id: p.id,
      label: p.label,
      icon: p.icon,
      hint: p.hint,
      soon: p.soon,
      treatment: {
        href: `/treatments/${c.slug}`,
        title: c.title,
        includes: c.subTreatments.map((s) => s.title),
        image: { src: img.src, width: img.width, height: img.height, alt: img.alt, representative: !!img.credit },
      },
    };
  });

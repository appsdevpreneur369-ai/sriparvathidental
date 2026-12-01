import Link from 'next/link';
import { categories } from '@/lib/content';
import { Icon } from '../ui/Icon';

/** A slow ribbon of every treatment area. Pauses on hover/focus; becomes a static wrapped list with "reduce motion". */
export function TreatmentMarquee() {
  return (
    <div className="marquee marquee-mask overflow-hidden py-2">
      <div className="marquee-track flex w-max animate-marquee">
        {[false, true].map((copy) => (
          <ul key={String(copy)} aria-hidden={copy || undefined} className={`flex shrink-0 flex-wrap justify-center gap-3 pr-3 motion-safe:flex-nowrap ${copy ? 'marquee-copy' : ''}`}>
            {categories.map((c) => (
              <li key={c.slug}>
                <Link href={`/treatments/${c.slug}`} tabIndex={copy ? -1 : undefined} className="group inline-flex min-h-[52px] items-center gap-3 whitespace-nowrap rounded-full border border-border bg-surface py-2 pl-2 pr-5 font-semibold text-text shadow-soft transition-colors hover:border-primary hover:bg-mintSoft">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-mintSoft text-primary transition-all duration-300 group-hover:rotate-12 group-hover:bg-primary group-hover:text-onDark">
                    <Icon name={c.icon} className="h-4 w-4" />
                  </span>
                  {c.shortTitle}
                </Link>
              </li>
            ))}
          </ul>
        ))}
      </div>
    </div>
  );
}

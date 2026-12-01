'use client';
import Image from 'next/image';
import Link from 'next/link';
import { useRef, useState, type KeyboardEvent } from 'react';
import { cn } from '@/lib/cn';
import { BookButton } from '../booking/BookButton';
import { Icon } from '../ui/Icon';

export type Symptom = {
  id: string;
  label: string;
  icon: string;
  hint: string;
  soon: boolean;
  treatment: { href: string; title: string; includes: string[]; image: { src: string; width: number; height: number; alt: string; representative: boolean } };
};

/**
 * "What's bothering you?" Choose on the left, see where care usually starts on the right, then book with the reason
 * already filled in. Guidance only, never a diagnosis.
 */
export function SymptomFinder({ items, callHref, callDisplay }: { items: Symptom[]; callHref: string | null; callDisplay: string | null }) {
  const [at, setAt] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const s = items[at];
  const onKey = (e: KeyboardEvent) => {
    const keys: Record<string, number> = { ArrowDown: at + 1, ArrowRight: at + 1, ArrowUp: at - 1, ArrowLeft: at - 1, Home: 0, End: items.length - 1 };
    if (!(e.key in keys)) return;
    e.preventDefault();
    const n = (keys[e.key] + items.length) % items.length;
    setAt(n);
    tabs.current[n]?.focus();
  };
  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_1.15fr] lg:items-start">
      <div role="tablist" aria-label="What is bothering you" className="grid grid-cols-2 gap-2.5">
        {items.map((it, i) => (
          <button
            key={it.id}
            ref={(el) => {
              tabs.current[i] = el;
            }}
            type="button"
            role="tab"
            id={`symptom-${it.id}`}
            aria-selected={i === at}
            aria-controls="symptom-panel"
            tabIndex={i === at ? 0 : -1}
            onClick={() => setAt(i)}
            onKeyDown={onKey}
            data-spotlight
            className={cn(
              'spotlight group flex min-h-[76px] flex-col items-start gap-2 rounded-2xl border p-3.5 text-left text-[0.92rem] font-semibold leading-snug transition-all duration-300 last:odd:col-span-2 hover:-translate-y-0.5 sm:flex-row sm:items-center sm:gap-3',
              i === at ? 'border-primary bg-primary text-onDark shadow-lift' : 'border-border bg-surface text-text shadow-soft hover:border-primary',
            )}
          >
            <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110', i === at ? 'bg-onDark/20 text-onDark' : 'bg-mintSoft text-primary')}>
              <Icon name={it.icon} className="h-5 w-5" />
            </span>
            {it.label}
          </button>
        ))}
      </div>

      <div id="symptom-panel" role="tabpanel" aria-labelledby={`symptom-${s.id}`} className="overflow-hidden rounded-[2rem] border border-border bg-surface shadow-lift lg:sticky lg:top-28">
        <div key={s.id} className="motion-safe:animate-fade-in">
          <div className="relative aspect-[16/8] overflow-hidden">
            <Image src={s.treatment.image.src} alt={s.treatment.image.alt} fill sizes="(min-width:1024px) 620px, 100vw" className="object-cover motion-safe:animate-zoom-in" />
            <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-navy/80 to-transparent" />
            {s.treatment.image.representative && <span className="absolute right-3 top-3 rounded-full bg-navy/75 px-3 py-1 text-xs font-medium text-onDark">Representative photo</span>}
            <p className="absolute bottom-4 left-5 right-5">
              <span className="block text-xs font-bold uppercase tracking-[0.18em] text-mintOnDark">Usually starts with</span>
              <span className="block font-heading text-2xl font-semibold text-onDark sm:text-3xl">{s.treatment.title}</span>
            </p>
          </div>
          <div className="p-5 sm:p-7">
            <p className="text-[1.05rem] text-text">{s.hint}</p>
            <ul className="mt-4 flex flex-wrap gap-2" aria-label="This area of care includes">
              {s.treatment.includes.map((t) => (
                <li key={t} className="rounded-full border border-border bg-surfaceAlt px-3 py-1 text-sm font-medium text-text">
                  {t}
                </li>
              ))}
            </ul>
            {s.soon && (
              <p className="mt-4 flex items-start gap-3 rounded-2xl border border-cta/50 bg-warningSoft px-4 py-3 text-[0.95rem]">
                <Icon name="triangle-alert" className="mt-0.5 h-5 w-5 shrink-0 text-warningText" />
                <span>
                  Severe pain, swelling or bleeding that will not stop?{' '}
                  {callHref ? (
                    <a href={callHref} className="font-bold text-warningText underline">
                      Call {callDisplay}
                    </a>
                  ) : (
                    'Please contact the clinic right away.'
                  )}
                </span>
              </p>
            )}
            <div className="mt-5 flex flex-wrap gap-3">
              <BookButton className="btn-cta" prefill={{ problem: s.id }}>
                <Icon name="calendar-check" className="h-4 w-4" /> Book for this
              </BookButton>
              <Link href={s.treatment.href} className="btn-ghost">
                What to expect <Icon name="arrow-right" className="h-4 w-4" />
              </Link>
            </div>
            <p className="mt-3 text-xs text-textSecondary">General guidance only. The dentist confirms what you need after examining you.</p>
          </div>
        </div>
      </div>
    </div>
  );
}

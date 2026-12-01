'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '@/lib/cn';
import { searchEntries, type SearchEntry } from '@/lib/search';
import { useBooking } from '../booking/BookingProvider';
import { Icon } from '../ui/Icon';

/** Header search (also Ctrl/⌘+K): jump to a treatment, guide or page, or start booking. */
export function QuickFind({ entries }: { entries: SearchEntry[] }) {
  const router = useRouter();
  const booking = useBooking();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [at, setAt] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDivElement>(null);
  const results = searchEntries(entries, q);

  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        // never stack over the booking or photo dialogs
        if (document.querySelector('[role=dialog]:not([data-quickfind])')) return;
        e.preventDefault();
        setOpen((v) => !v);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (!open) return;
    setQ('');
    setAt(0);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    input.current?.focus();
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  const close = (restore = true) => {
    setOpen(false);
    if (restore) trigger.current?.focus();
  };
  const go = (e: SearchEntry) => {
    close(false);
    router.push(e.href);
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      setAt((i) => Math.max(0, Math.min(i + (e.key === 'ArrowDown' ? 1 : -1), results.length - 1)));
    } else if (e.key === 'Enter' && e.target === input.current && results[at]) {
      e.preventDefault();
      go(results[at]);
    } else if (e.key === 'Tab' && dialog.current) {
      const f = Array.from(dialog.current.querySelectorAll<HTMLElement>('input,button'));
      const i = f.indexOf(document.activeElement as HTMLElement);
      e.preventDefault();
      f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length]?.focus();
    }
  };

  return (
    <>
      <button ref={trigger} type="button" onClick={() => setOpen(true)} aria-label="Search the site" aria-haspopup="dialog" className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-tint text-primaryDeep transition hover:scale-105 hover:bg-mintSoft">
        <Icon name="search" className="h-5 w-5" />
      </button>
      {open &&
        createPortal(
          <div className="fixed inset-0 z-[70] flex items-start justify-center px-3 pt-[8vh]" onKeyDown={onKey}>
            <div aria-hidden="true" className="absolute inset-0 bg-navy/55 backdrop-blur-sm motion-safe:animate-fade-in" onClick={() => close()} />
            <div ref={dialog} role="dialog" aria-modal="true" aria-label="Search the site" data-quickfind className="relative flex max-h-[80vh] w-full max-w-xl flex-col overflow-hidden rounded-[1.75rem] bg-surface shadow-lift motion-safe:animate-zoom-in">
              <div className="flex items-center gap-3 border-b border-border px-4">
                <Icon name="search" className="h-5 w-5 shrink-0 text-primary" />
                <input
                  ref={input}
                  value={q}
                  onChange={(e) => {
                    setQ(e.target.value);
                    setAt(0);
                  }}
                  placeholder="Search treatments, e.g. root canal"
                  aria-label="Search treatments, guides and pages"
                  role="combobox"
                  aria-expanded="true"
                  aria-controls="quickfind-list"
                  aria-activedescendant={results[at] ? `qf-${at}` : undefined}
                  className="min-h-[60px] w-full bg-transparent text-base text-text outline-none placeholder:text-textSecondary"
                />
                <button type="button" onClick={() => close()} aria-label="Close search" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-text hover:bg-tint">
                  <Icon name="x" />
                </button>
              </div>
              <ul id="quickfind-list" role="listbox" aria-label="Results" className="overflow-y-auto p-2">
                {results.map((r, i) => (
                  <li key={r.href} id={`qf-${i}`} role="option" aria-selected={i === at}>
                    <button type="button" tabIndex={-1} onClick={() => go(r)} onPointerEnter={() => setAt(i)} className={cn('flex min-h-[56px] w-full items-center justify-between gap-3 rounded-2xl px-4 py-2 text-left', i === at && 'bg-mintSoft')}>
                      <span className="min-w-0">
                        <span className="block truncate font-semibold text-text">{r.title}</span>
                        {r.hint && <span className="block truncate text-sm text-textSecondary">{r.hint}</span>}
                      </span>
                      <span className="shrink-0 rounded-full border border-border px-2.5 py-0.5 text-xs font-semibold text-primaryDeep">{r.group}</span>
                    </button>
                  </li>
                ))}
              </ul>
              {!results.length && (
                <p role="status" className="px-6 pb-4 text-textSecondary">
                  Nothing matched “{q}”. Try a symptom or treatment name.
                </p>
              )}
              <div className="border-t border-border bg-surfaceAlt p-3">
                <button
                  type="button"
                  className="btn-cta w-full"
                  onClick={() => {
                    close();
                    booking.open();
                  }}
                >
                  <Icon name="calendar-check" className="h-4 w-4" /> Book an appointment
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}

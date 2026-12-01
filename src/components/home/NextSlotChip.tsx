'use client';
import { useEffect, useState } from 'react';
import { nextSlotText } from '@/lib/booking/slotText';
import { useBooking } from '../booking/BookingProvider';
import { Icon } from '../ui/Icon';

/**
 * Live "next free slot" from ClinicFlow247, shown only when the booking system answers with a real slot (never a
 * guess). Tapping it opens booking. Loads after the page is idle so it never delays the first paint.
 */
export function NextSlotChip({ className }: { className?: string }) {
  const { config, open } = useBooking();
  const [text, setText] = useState<string | null>(null);

  useEffect(() => {
    if (!config.api.baseUrl || !config.api.clinicSlug) return;
    let gone = false;
    let t = 0;
    const lookUp = async () => {
      try {
        const { resolveBookingService } = await import('@/lib/booking/services');
        const { service, mode } = await resolveBookingService(config);
        if (!service || mode !== 'clinicflow') return;
        const [branch] = await service.getBranches();
        const next = await service.getNextAvailable(
          config.doctors.map((d) => d.slug),
          branch.id,
        );
        if (!gone && next) setText(nextSlotText(next.date, next.time, config.timezone));
      } catch {
        /* no chip when the booking system is unreachable */
      }
    };
    // Wait for the page to load, then a quiet moment.
    const schedule = () => {
      t = window.setTimeout(lookUp, 2500);
    };
    if (document.readyState === 'complete') schedule();
    else window.addEventListener('load', schedule, { once: true });
    return () => {
      gone = true;
      window.removeEventListener('load', schedule);
      window.clearTimeout(t);
    };
  }, [config]);

  if (!text) return null;
  return (
    <button type="button" onClick={() => open()} aria-haspopup="dialog" className={className}>
      <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-onDark">
        <Icon name="calendar-clock" className="h-5 w-5" />
        <span aria-hidden="true" className="absolute -right-1 -top-1 h-3 w-3 rounded-full border-2 border-surface bg-success motion-safe:animate-pulse" />
      </span>
      <span className="text-left leading-tight">
        <span className="block text-[0.7rem] font-bold uppercase tracking-[0.14em] text-primary">Next free slot</span>
        <span className="block font-heading text-[1.02rem] font-semibold text-text">{text}</span>
      </span>
    </button>
  );
}

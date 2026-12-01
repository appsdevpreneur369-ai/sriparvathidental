'use client';
import { useRef, useState, type FormEvent, type ReactNode } from 'react';
import { BookingError } from '@/lib/booking/api';
import { todayInZone } from '@/lib/booking/dates';
import { EMPTY_ENQUIRY, sendEnquiry, validateEnquiry, type EnquiryForm as Form } from '@/lib/enquiry';
import { useBooking } from '../booking/BookingProvider';
import { Icon } from '../ui/Icon';

/** Ask-a-question form. Saves a real enquiry for the clinic in ClinicFlow247; never claims success unless it was saved. */
export function EnquiryForm({ topics }: { topics: string[] }) {
  const { config } = useBooking();
  const [f, setF] = useState<Form>(EMPTY_ENQUIRY);
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const today = todayInZone(config.timezone);
  const errors = tried ? validateEnquiry(f, today) : {};
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((p) => ({ ...p, [k]: v }));
  const { telHref, phoneDisplay } = config.clinic;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    setProblem(null);
    const first = Object.keys(validateEnquiry(f, today))[0];
    if (first) {
      formRef.current?.querySelector<HTMLElement>(`#enq-${first}`)?.focus();
      return;
    }
    setBusy(true);
    try {
      await sendEnquiry(config.api, f);
      setSent(true);
    } catch (err) {
      const kind = err instanceof BookingError ? err.kind : 'server';
      setProblem(kind === 'rateLimit' ? 'Too many messages from this connection. Please try again later.' : 'Your message could not be sent just now.');
    } finally {
      setBusy(false);
    }
  };

  if (sent)
    return (
      <div role="status" className="flex flex-col items-start rounded-[2rem] border border-border bg-surface p-8 shadow-lift motion-safe:animate-zoom-in">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-success text-onDark">
          <Icon name="check" className="h-7 w-7" strokeWidth={3} />
        </span>
        <h3 className="mt-4 text-2xl">Message sent</h3>
        <p className="mt-2 text-textSecondary">The clinic has your question and will contact you. This is not a confirmed appointment.</p>
        <button type="button" className="btn-ghost mt-6" onClick={() => (setSent(false), setTried(false), setF(EMPTY_ENQUIRY))}>
          Send another message
        </button>
      </div>
    );

  return (
    <form ref={formRef} noValidate onSubmit={submit} className="rounded-[2rem] border border-border bg-surface p-5 shadow-lift sm:p-8">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="enq-name" label="Your name" error={errors.name}>
          <input id="enq-name" className="input" autoComplete="name" value={f.name} onChange={(e) => set('name', e.target.value)} aria-invalid={!!errors.name} aria-describedby={errors.name ? 'enq-name-err' : undefined} />
        </Field>
        <Field id="enq-phone" label="Mobile number" error={errors.phone}>
          <input id="enq-phone" className="input" type="tel" inputMode="numeric" autoComplete="tel-national" value={f.phone} onChange={(e) => set('phone', e.target.value)} aria-invalid={!!errors.phone} aria-describedby={errors.phone ? 'enq-phone-err' : undefined} />
        </Field>
        <Field id="enq-email" label="Email" error={errors.email}>
          <input id="enq-email" className="input" type="email" autoComplete="email" value={f.email} onChange={(e) => set('email', e.target.value)} aria-invalid={!!errors.email} aria-describedby={errors.email ? 'enq-email-err' : undefined} />
        </Field>
        <Field id="enq-date" label="Preferred day (optional)" error={errors.date}>
          <input id="enq-date" className="input" type="date" min={today} value={f.date} onChange={(e) => set('date', e.target.value)} aria-invalid={!!errors.date} aria-describedby={errors.date ? 'enq-date-err' : undefined} />
        </Field>
      </div>
      <div className="mt-4" role="group" aria-label="Quick topics">
        <div className="flex flex-wrap gap-2">
          {topics.map((t) => (
            <button key={t} type="button" className="chip !text-sm" onClick={() => set('message', f.message.includes(t) ? f.message : `${f.message ? `${f.message.trim()}\n` : ''}${t}: `)}>
              <Icon name="sparkle" className="h-3.5 w-3.5 text-primary" /> {t}
            </button>
          ))}
        </div>
      </div>
      <div className="mt-4">
        <Field id="enq-message" label="Your question" error={errors.message}>
          <textarea id="enq-message" className="input min-h-[110px] py-3" rows={4} maxLength={4000} value={f.message} onChange={(e) => set('message', e.target.value)} aria-invalid={!!errors.message} aria-describedby={errors.message ? 'enq-message-err' : undefined} />
        </Field>
      </div>
      <div className="hidden" aria-hidden="true">
        <label htmlFor="enq-website">Website</label>
        <input id="enq-website" tabIndex={-1} autoComplete="off" value={f.honeypot} onChange={(e) => set('honeypot', e.target.value)} />
      </div>
      <label className="mt-4 flex min-h-[44px] cursor-pointer items-start gap-3 text-sm text-text">
        <input id="enq-consent" type="checkbox" checked={f.consent} onChange={(e) => set('consent', e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-primary" aria-describedby={errors.consent ? 'enq-consent-err' : undefined} />
        <span>
          I agree that the clinic may contact me about this question, and I have read the{' '}
          <a href={config.privacyHref} target="_blank" rel="noopener" className="font-semibold text-primary underline">
            privacy policy
          </a>
          .
        </span>
      </label>
      {errors.consent && (
        <p id="enq-consent-err" className="mt-1 text-sm font-medium text-warning">
          {errors.consent}
        </p>
      )}
      {problem && (
        <p role="alert" className="mt-4 rounded-2xl border border-cta/50 bg-warningSoft px-4 py-3 text-[0.95rem]">
          {problem}{' '}
          {telHref && (
            <>
              Please{' '}
              <a href={telHref} className="font-bold text-warningText underline">
                call {phoneDisplay}
              </a>
              .
            </>
          )}
        </p>
      )}
      <button type="submit" className="btn-primary mt-5 w-full sm:w-auto" disabled={busy}>
        <Icon name={busy ? 'loader' : 'send'} className={busy ? 'h-4 w-4 animate-spin' : 'h-4 w-4'} /> {busy ? 'Sending…' : 'Send question'}
      </button>
    </form>
  );
}

function Field({ id, label, error, children }: { id: string; label: string; error?: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-text">
        {label}
      </label>
      {children}
      {error && (
        <p id={`${id}-err`} className="mt-1 text-sm font-medium text-warning">
          {error}
        </p>
      )}
    </div>
  );
}

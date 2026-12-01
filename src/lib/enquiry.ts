// Website enquiry → ClinicFlow247 lead (POST /clinics/public/{slug}/leads, part of the plan's website module). Pure
// helpers + the one network call; success is reported only when the API returns the saved lead.
import { LeadSchema, parseResponse, safeFetch, BookingError } from './booking/api';
import { isValidEmail, isValidFullName, normalizeIndianMobile } from './booking/validation';

export type EnquiryForm = { name: string; phone: string; email: string; date: string; message: string; consent: boolean; honeypot: string };
export type EnquiryErrors = Partial<Record<'name' | 'phone' | 'email' | 'date' | 'message' | 'consent', string>>;

export const EMPTY_ENQUIRY: EnquiryForm = { name: '', phone: '', email: '', date: '', message: '', consent: false, honeypot: '' };

export function validateEnquiry(f: EnquiryForm, today: string): EnquiryErrors {
  const e: EnquiryErrors = {};
  if (!isValidFullName(f.name) || f.name.trim().length > 150) e.name = 'Please enter your name.';
  if (!normalizeIndianMobile(f.phone)) e.phone = 'Enter a 10-digit mobile number.';
  if (!isValidEmail(f.email)) e.email = 'Enter a valid email address.';
  if (f.date && f.date < today) e.date = 'Choose today or a later day.';
  if (f.message.trim().length < 3) e.message = 'Tell us briefly what you would like to ask.';
  else if (f.message.length > 4000) e.message = 'Please keep the message shorter.';
  if (!f.consent) e.consent = 'Please tick the box to continue.';
  return e;
}

export function leadBody(f: EnquiryForm) {
  return {
    name: f.name.trim(),
    email: f.email.trim(),
    phone: `+91${normalizeIndianMobile(f.phone)}`,
    ...(f.date ? { preferredDate: f.date } : {}),
    message: `Question from the website.\n${f.message.trim()}`,
    consentGiven: f.consent,
    companyWebsite: f.honeypot,
  };
}

/** Returns the saved lead's id; throws BookingError (network / rateLimit / server / request …) otherwise. */
export async function sendEnquiry(api: { baseUrl: string; clinicSlug: string }, f: EnquiryForm): Promise<string> {
  if (!api.baseUrl || !api.clinicSlug) throw new BookingError('unavailable');
  const res = await safeFetch(`${api.baseUrl}/clinics/public/${encodeURIComponent(api.clinicSlug)}/leads`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(leadBody(f)),
    timeoutMs: 30000,
  });
  return (await parseResponse(res, LeadSchema)).id;
}

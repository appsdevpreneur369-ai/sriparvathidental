import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { selectMode } from '@/lib/booking/selectMode';
import { nextSlotText } from '@/lib/booking/slotText';
import { contactChannels } from '@/lib/contact';
import { splitCount } from '@/lib/count';
import { EMPTY_ENQUIRY, leadBody, sendEnquiry, validateEnquiry } from '@/lib/enquiry';
import { channelPhrases } from '@/lib/features';
import { searchEntries, type SearchEntry } from '@/lib/search';
import { content } from './fixtures';

const read = (f: string) => fs.readFileSync(path.join(__dirname, '..', 'content', f), 'utf8');

describe('WhatsApp switch (content/features.json)', () => {
  it('is OFF until the owner says otherwise', () => {
    expect(JSON.parse(read('features.json')).whatsapp.enabled).toBe(false);
  });
  it('off: no wa.me channel even with an approved number; calls keep working', () => {
    const off = contactChannels(content.clinic, false);
    expect(off.whatsapp).toBeNull();
    expect(off.call?.href).toBe('tel:+917893936489');
  });
  it('off: booking can never fall back to WhatsApp', () => {
    const r = selectMode('clinicflow', { clinicflow: { ok: false }, enquiry: { ok: false } }, !!contactChannels(content.clinic, false).whatsapp);
    expect(r.mode).toBe('unavailable');
  });
  it('on: one flag brings the channel back', () => {
    expect(contactChannels(content.clinic, true).whatsapp?.digits).toBe('917893936489');
  });
  it('consent and legal copy name WhatsApp only while it is on, via {{tokens}}', () => {
    expect(Object.values(channelPhrases(false)).join()).not.toMatch(/WhatsApp/);
    expect(Object.values(channelPhrases(true)).every((v) => v.includes('WhatsApp'))).toBe(true);
    for (const f of ['booking.json', 'legal/privacy.md', 'legal/terms.md']) expect(read(f), f).toMatch(/\{\{(contactMethods|confirmationChannels)\}\}/);
    expect(JSON.parse(read('booking.json')).consent).not.toMatch(/WhatsApp/);
    expect(read('legal/privacy.md') + read('legal/terms.md')).not.toMatch(/WhatsApp/);
    for (const f of ['home.json', 'about.json', 'faqs.json', 'pages.json', 'emergency.json', 'services.json', 'tour.json']) expect(read(f), f).not.toMatch(/whatsapp/i);
  });
});

describe('enquiry form (ClinicFlow lead)', () => {
  const good = { ...EMPTY_ENQUIRY, name: 'Lakshmi', phone: '98765 43210', email: 'lakshmi@example.com', message: 'Do you treat children?', consent: true };
  it('requires name, mobile, email, a message and consent', () => {
    expect(Object.keys(validateEnquiry(EMPTY_ENQUIRY, '2026-12-01')).sort()).toEqual(['consent', 'email', 'message', 'name', 'phone']);
    expect(validateEnquiry(good, '2026-12-01')).toEqual({});
    expect(validateEnquiry({ ...good, date: '2026-11-30' }, '2026-12-01').date).toBeTruthy();
  });
  it('sends the core LeadRequest shape with a normalised number', () => {
    expect(leadBody(good)).toEqual({ name: 'Lakshmi', email: 'lakshmi@example.com', phone: '+919876543210', message: 'Question from the website.\nDo you treat children?', consentGiven: true, companyWebsite: '' });
    expect(leadBody({ ...good, date: '2026-12-05' }).preferredDate).toBe('2026-12-05');
  });
  it('never reports success without a configured API', async () => {
    await expect(sendEnquiry({ baseUrl: '', clinicSlug: '' }, good)).rejects.toMatchObject({ kind: 'unavailable' });
  });
});

describe('site search', () => {
  const e: SearchEntry[] = [
    { title: 'Gum Treatment', group: 'Treatments', href: '/treatments/gum-treatment', hint: 'Deep cleaning' },
    { title: 'Root Canal Treatment', group: 'Treatments', href: '/treatments/root-canal-treatment', hint: 'Crown after root canal' },
    { title: 'Contact', group: 'Pages', href: '/contact', keywords: 'address map phone' },
  ];
  it('matches every word, titles first', () => {
    expect(searchEntries(e, 'root canal')[0].href).toBe('/treatments/root-canal-treatment');
    expect(searchEntries(e, 'phone')[0].href).toBe('/contact');
    expect(searchEntries(e, 'treatment gum')).toHaveLength(1);
    expect(searchEntries(e, 'xyz')).toEqual([]);
    expect(searchEntries(e, '  ')).toHaveLength(3);
  });
});

describe('small helpers', () => {
  it('counts only plain leading numbers', () => {
    expect(splitCount('4.8★')).toEqual({ target: 4.8, decimals: 1, suffix: '★' });
    expect(splitCount('7 days')).toEqual({ target: 7, decimals: 0, suffix: ' days' });
    expect(splitCount('9:30 PM')).toBeNull();
    expect(splitCount('MDS')).toBeNull();
  });
  it('words the next free slot in the clinic time zone', () => {
    const now = new Date('2026-12-01T20:00:00Z'); // 2 Dec 01:30 IST
    expect(nextSlotText('2026-12-02', '17:40', 'Asia/Kolkata', now)).toBe('Today, 5:40 PM');
    expect(nextSlotText('2026-12-03', '09:30', 'Asia/Kolkata', now)).toBe('Tomorrow, 9:30 AM');
    expect(nextSlotText('2026-12-07', '12:00', 'Asia/Kolkata', now)).toMatch(/^Mon,? 7 Dec, 12:00 PM$/);
  });
});

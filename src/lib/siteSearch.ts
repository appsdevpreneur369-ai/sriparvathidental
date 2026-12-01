// Entries for the header search, built from content.
import 'server-only';
import { articles, categories, siteDoctors, siteNav } from './content';
import type { SearchEntry } from './search';

export function siteSearchEntries(): SearchEntry[] {
  return [
    ...categories.map((c) => ({
      title: c.title,
      group: 'Treatments' as const,
      href: `/treatments/${c.slug}`,
      hint: c.subTreatments.map((s) => s.title).join(', '),
      keywords: `${c.shortTitle} ${c.short}`,
    })),
    ...siteNav.header.filter((n) => n.href.startsWith('/')).map((n) => ({ title: n.label, group: 'Pages' as const, href: n.href })),
    { title: 'Contact, timings and directions', group: 'Pages' as const, href: '/contact', keywords: 'address map phone hours location' },
    { title: 'Ask the clinic a question', group: 'Pages' as const, href: '/contact#ask', keywords: 'enquiry message query' },
    { title: 'Dental emergency', group: 'Pages' as const, href: '/emergency', keywords: 'pain swelling bleeding broken knocked out urgent' },
    ...siteDoctors.map((d) => ({ title: d.displayName, group: 'Pages' as const, href: `/doctors/${d.slug}`, hint: `${d.qualification} · ${d.specialty}`, keywords: 'doctor dentist' })),
    ...articles.map((a) => ({ title: a.meta.title, group: 'Guides' as const, href: `/patient-education/${a.meta.slug}`, hint: a.meta.description })),
  ].filter((e, i, all) => all.findIndex((x) => x.href === e.href) === i);
}

// Site search for the quick-find dialog. Pure (unit-tested).

export type SearchEntry = { title: string; group: 'Treatments' | 'Guides' | 'Pages'; href: string; hint?: string; keywords?: string };

const norm = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9 ]+/g, ' ');

/** Every typed word must appear somewhere in the entry; title matches rank first. Empty query → the first `limit`. */
export function searchEntries(entries: SearchEntry[], query: string, limit = 8): SearchEntry[] {
  const words = norm(query).split(' ').filter(Boolean);
  if (!words.length) return entries.slice(0, limit);
  return entries
    .map((e, i) => {
      const title = norm(e.title);
      const all = `${title} ${norm(`${e.hint ?? ''} ${e.keywords ?? ''}`)}`;
      if (!words.every((w) => all.includes(w))) return null;
      const score = words.reduce((n, w) => n + (title.startsWith(w) ? 3 : title.includes(w) ? 2 : 0), 0);
      return { e, score, i };
    })
    .filter((x): x is NonNullable<typeof x> => !!x)
    .sort((a, b) => b.score - a.score || a.i - b.i)
    .slice(0, limit)
    .map((x) => x.e);
}

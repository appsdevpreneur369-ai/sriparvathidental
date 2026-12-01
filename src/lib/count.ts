/** "4.8★" → count to 4.8 then "★". Null for anything that isn't a plain leading number (e.g. "9:30 PM", "MDS"). Pure. */
export function splitCount(value: string): { target: number; decimals: number; suffix: string } | null {
  const m = value.match(/^(\d+)(\.\d+)?(?![\d:.,])(.*)$/);
  if (!m) return null;
  return { target: Number(m[1] + (m[2] ?? '')), decimals: m[2] ? m[2].length - 1 : 0, suffix: m[3] };
}

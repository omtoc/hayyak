import type { Listing } from '@/data/types';

const STOP = new Set(['the', 'a', 'an', 'for', 'in', 'to', 'we', 'are', 'near', 'of', 'and', 'with', 'some', 'i', 'want', 'me', 'my', 'our', 'at', 'as', 'on', 'by', 'is', 'it', 'or', 'from', 'people', 'في', 'من', 'على', 'الى', 'إلى', 'و', 'مع']);

/** Fallback ranking when no AI key is configured: simple token overlap. */
export function keywordSearch(query: string, listings: Listing[]): Listing[] {
  const tokens = query
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter((t) => t.length > 1 && !STOP.has(t));
  if (!tokens.length) return [];
  const campIntent = /camp|camping|مخيم|خيمة|desert|moreeb|مرعب/i.test(query);
  const scored = listings.map((l) => {
    // Strong fields: what they sell. Weak fields: where they are and free text.
    const strong = [l.name_en, l.name_ar, ...l.offers_en, ...l.offers_ar, ...l.tags, l.category].join(' ').toLowerCase();
    const weak = [l.description_en, l.description_ar, l.area_en, l.area_ar].join(' ').toLowerCase();
    let score = tokens.reduce((s, t) => s + (strong.includes(t) ? 3 : weak.includes(t) ? 1 : 0), 0);
    if (score > 0 && campIntent && l.delivers_to_camps) score += 1;
    return { l, score };
  });
  const best = Math.max(0, ...scored.map((x) => x.score));
  return scored
    .filter((x) => x.score > 0 && x.score >= best / 2)
    .sort((a, b) => b.score - a.score)
    .map((x) => x.l);
}

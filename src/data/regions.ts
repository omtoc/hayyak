import type { Listing } from './types';

/** The parts of Al Dhafra a visitor thinks in, for filtering long lists. */
export type RegionId = 'liwa' | 'mz' | 'mirfa' | 'west';

export const REGIONS: { id: RegionId; en: string; ar: string }[] = [
  { id: 'liwa', en: 'Liwa', ar: 'ليوا' },
  { id: 'mz', en: 'Madinat Zayed', ar: 'مدينة زايد' },
  { id: 'mirfa', en: 'Mirfa', ar: 'المرفأ' },
  { id: 'west', en: 'Ghayathi, Ruwais and Sila', ar: 'غياثي والرويس والسلع' },
];

/** From the listing's location: Liwa sits south of 23.4°N, Madinat Zayed inland, Mirfa on the coast to the east, the rest to the west. */
export function regionOf(l: Pick<Listing, 'lat' | 'lng'>): RegionId | undefined {
  if (l.lat == null || l.lng == null) return undefined;
  if (l.lat < 23.4) return 'liwa';
  if (l.lat < 23.9 && l.lng >= 53.3) return 'mz';
  if (l.lng >= 53.2) return 'mirfa';
  return 'west';
}

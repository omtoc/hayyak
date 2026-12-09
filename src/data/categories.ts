import type { CategoryId } from './types';

export const CATEGORIES: { id: CategoryId; emoji: string; en: string; ar: string; color: string }[] = [
  { id: 'food', emoji: '🍲', en: 'Food', ar: 'أكل', color: '#F4D9B8' },
  { id: 'farms', emoji: '🌴', en: 'Farms & Dates', ar: 'مزارع وتمور', color: '#E2E8C7' },
  { id: 'experiences', emoji: '🐪', en: 'Experiences', ar: 'تجارب', color: '#F6CFC0' },
  { id: 'camp', emoji: '⛺', en: 'Camp Services', ar: 'خدمات المخيمات', color: '#D9E4EE' },
  { id: 'souvenirs', emoji: '🧺', en: 'Souvenirs', ar: 'هدايا تذكارية', color: '#EADCF0' },
];

export const categoryById = (id: CategoryId) => CATEGORIES.find((c) => c.id === id)!;

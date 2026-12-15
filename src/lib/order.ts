import { useSyncExternalStore } from 'react';

import type { Listing } from '@/data/types';
import { haptic } from './haptics';
import type { Lang } from './i18n';
import { cleanName } from './listing';
import { dismissToast } from './toast';

/** Which business the order sheet is open for. Any screen can open it; the sheet lives at the root. */
let target: Listing | null = null;
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());

export function openOrder(listing: Listing) {
  haptic.tap();
  // The sheet takes over the screen, so nothing should float on top of it.
  dismissToast();
  target = listing;
  emit();
}

export function closeOrder() {
  if (!target) return;
  target = null;
  emit();
}

const subscribe = (f: () => void) => {
  subs.add(f);
  return () => {
    subs.delete(f);
  };
};

export const useOrderTarget = () => useSyncExternalStore(subscribe, () => target, () => null);

export type OrderDraft = {
  /** Indexes into the listing's offers. */
  items: number[];
  people: number;
  when: 'today' | 'tomorrow' | 'later';
  how: 'deliver' | 'pickup';
  note: string;
};

const peopleAr = (n: number) => (n === 1 ? 'شخص واحد' : n === 2 ? 'شخصان' : n <= 10 ? `${n} أشخاص` : `${n} شخصًا`);

/**
 * The WhatsApp message. Local businesses read Arabic, so the order always leads in Arabic;
 * an English copy follows when the visitor is using the app in English.
 */
export function composeOrder(listing: Listing, d: OrderDraft, lang: Lang) {
  const nameAr = cleanName(listing.name_ar || listing.name_en);
  const nameEn = cleanName(listing.name_en);
  const note = d.note.trim();
  const itemsAr = d.items.map((i) => listing.offers_ar[i] ?? listing.offers_en[i]).filter(Boolean);
  const itemsEn = d.items.map((i) => listing.offers_en[i]).filter(Boolean);

  const ar = [
    `السلام عليكم ${nameAr}`,
    itemsAr.length ? 'وجدتكم في تطبيق حيّاك وأرغب في طلب:' : 'وجدتكم في تطبيق حيّاك وأرغب في الطلب.',
    ...itemsAr.map((o) => `• ${o}`),
    `العدد: ${peopleAr(d.people)}`,
    `الموعد: ${{ today: 'اليوم', tomorrow: 'غدًا', later: 'نتفق على اليوم' }[d.when]}`,
    `الاستلام: ${d.how === 'deliver' ? 'توصيل (سأرسل موقعي)' : 'أستلمه بنفسي'}`,
    note ? `ملاحظة: ${note}` : '',
  ].filter(Boolean);
  if (lang === 'ar') return ar.join('\n');

  const en = [
    `Hello ${nameEn}, I found you on Hayyak and I'd like to order${itemsEn.length ? ':' : '.'}`,
    ...itemsEn.map((o) => `• ${o}`),
    `For: ${d.people} ${d.people === 1 ? 'person' : 'people'}`,
    `When: ${{ today: 'Today', tomorrow: 'Tomorrow', later: 'A day we agree on' }[d.when]}`,
    `How: ${d.how === 'deliver' ? 'Delivery (I will send my location)' : 'I will pick it up'}`,
    note ? `Note: ${note}` : '',
  ].filter(Boolean);
  return `${ar.join('\n')}\n\n${en.join('\n')}`;
}

import { Linking } from 'react-native';

import type { Listing } from '@/data/types';
import { track } from './api';
import { haptic } from './haptics';
import type { Lang } from './i18n';

/**
 * How a visitor reaches a business, best first: WhatsApp (the order sheet), a phone call,
 * or, for places that publish no number at all, directions to walk in.
 */
export type Contact = 'whatsapp' | 'call' | 'map' | 'none';

export const hasMap = (l: Pick<Listing, 'lat' | 'lng'>) => l.lat != null && l.lng != null;

export function primaryContact(l: Listing): Contact {
  if (l.whatsapp || l.sample) return 'whatsapp';
  if (l.phone) return 'call';
  if (hasMap(l)) return 'map';
  return 'none';
}

export function openDirections(l: Pick<Listing, 'lat' | 'lng'>) {
  haptic.tap();
  Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${l.lat},${l.lng}`).catch(() => {});
}

export function callListing(l: Listing, lang: Lang) {
  if (!l.phone) return;
  haptic.tap();
  track('call_tap', { listing_id: l.id, lang });
  Linking.openURL(`tel:+${l.phone}`).catch(() => {});
}

export function openLink(url: string) {
  haptic.tap();
  Linking.openURL(url).catch(() => {});
}

/**
 * 971501234567 → +971 50 123 4567, 97128822678 → +971 2 882 2678.
 * Wrapped in a left-to-right isolate so the digit groups keep their order inside Arabic text.
 */
export function formatPhone(digits: string) {
  const local = digits.replace(/^971/, '');
  const pretty =
    local.length === 9 && local.startsWith('5')
      ? `+971 ${local.slice(0, 2)} ${local.slice(2, 5)} ${local.slice(5)}`
      : local.length === 8
        ? `+971 ${local[0]} ${local.slice(1, 4)} ${local.slice(4)}`
        : `+${digits}`;
  return `⁦${pretty}⁩`;
}

/** "liwadates.com" from "https://www.liwadates.com/". */
export const prettyUrl = (url: string) => url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');

const MONTHS = {
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  ar: ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'],
};

/** 2026-12-14 → "14 Dec 2026" / "14 ديسمبر 2026", the same on the server and in the browser. */
export function formatDay(iso: string, lang: Lang) {
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  return `${d} ${MONTHS[lang][m - 1]} ${y}`;
}

import { Platform, Share } from 'react-native';

import type { Listing } from '@/data/types';
import { haptic } from './haptics';
import { toast } from './toast';

/** Seller name without the "(sample …)" marker; the Demo chip shows that instead. */
export function cleanName(name: string) {
  return name.replace(/\s*[(（](sample[^)）]*|نموذج[^)）]*)[)）]\s*/gi, ' ').trim();
}

/** Public site address for links shared from the phone app. Set EXPO_PUBLIC_SITE_URL once the site is live. */
const SITE = process.env.EXPO_PUBLIC_SITE_URL?.replace(/\/$/, '');

/** Tal Moreeb, where the festival camps are. */
const MOREEB = { lat: 22.975, lng: 53.785 };

/** Straight-line distance to Tal Moreeb in km, when the listing has a location. */
export function kmFromMoreeb(l: Pick<Listing, 'lat' | 'lng'>) {
  if (l.lat == null || l.lng == null) return undefined;
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(l.lat - MOREEB.lat);
  const dLng = rad(l.lng - MOREEB.lng);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(MOREEB.lat)) * Math.cos(rad(l.lat)) * Math.sin(dLng / 2) ** 2;
  return Math.max(1, Math.round(6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))));
}

/** Share a listing: the system share sheet where there is one, otherwise copy the link and say so. */
export async function shareListing(listing: Listing, title: string, copied: string) {
  haptic.tap();
  if (Platform.OS !== 'web') {
    const url = SITE ? `${SITE}/listing/${listing.id}` : `hayyak://listing/${listing.id}`;
    Share.share({ title, message: `${title}\n${url}`, url }).catch(() => {});
    return;
  }
  const url = `${window.location.origin}/listing/${listing.id}`;
  if (typeof navigator.share === 'function') {
    // Rejects when the visitor closes the sheet, which is not an error.
    navigator.share({ title, url }).catch(() => {});
    return;
  }
  try {
    await navigator.clipboard.writeText(url);
    toast(copied, { icon: 'link' });
  } catch {
    // Clipboard blocked (insecure origin or denied): nothing useful to tell the visitor.
  }
}

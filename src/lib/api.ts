import { Linking } from 'react-native';

import type { EventType, Listing, SearchResponse } from '@/data/types';
import type { Lang } from './i18n';

/** One anonymous id per app launch, used to count distinct visitors. */
export const SESSION_ID = Math.random().toString(36).slice(2) + Date.now().toString(36);

async function json<T>(res: Response): Promise<T> {
  const body = await res.json();
  if (!res.ok) throw new Error(body?.error ?? `HTTP ${res.status}`);
  return body as T;
}

export const api = {
  listings: (category?: string) =>
    fetch(`/api/listings${category ? `?category=${category}` : ''}`).then((r) => json<{ listings: Listing[] }>(r)),
  listing: (id: string) => fetch(`/api/listing?id=${encodeURIComponent(id)}`).then((r) => json<{ listing: Listing }>(r)),
  search: (query: string, lang: Lang) =>
    fetch('/api/search', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ query, lang, session_id: SESSION_ID }),
    }).then((r) => json<SearchResponse>(r)),
  impact: () =>
    fetch('/api/impact').then((r) =>
      json<{ visitors: number; searches: number; whatsapp_taps: number; local_taps: number; sellers_reached: number }>(r),
    ),
};

export function track(type: EventType, extra: { listing_id?: string; lang?: Lang } = {}) {
  fetch('/api/track', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ type, session_id: SESSION_ID, ...extra }),
    keepalive: true,
  }).catch(() => {});
}

/** Team number for "update my listing". Set EXPO_PUBLIC_TEAM_WHATSAPP (digits only). */
export const TEAM_WHATSAPP = process.env.EXPO_PUBLIC_TEAM_WHATSAPP ?? '971500000000';

export function openWhatsApp(phone: string, text: string) {
  const url = `https://wa.me/${phone.replace(/\D/g, '')}?text=${encodeURIComponent(text)}`;
  return Linking.openURL(url);
}

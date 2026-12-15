import type { SearchHit, SearchResponse } from '@/data/types';
import { aiEnabled, aiSearch } from '@/server/ai';
import { keywordSearch } from '@/server/keyword-search';
import { publicListing } from '@/server/public';
import { getStore } from '@/server/store';

export async function POST(request: Request) {
  const { query, session_id, lang } = (await request.json()) as { query?: string; session_id?: string; lang?: 'en' | 'ar' };
  const q = (query ?? '').trim();
  if (!q) return Response.json({ error: 'empty query' }, { status: 400 });

  const store = getStore();
  const listings = await store.listListings();
  if (session_id) store.track({ type: 'search', query: q, session_id, lang }).catch(() => {});

  let hits: SearchHit[] = [];
  let mode: SearchResponse['mode'] = 'keyword';
  if (aiEnabled()) {
    try {
      const matches = await aiSearch(q, listings);
      if (matches) {
        const byId = new Map(listings.map((l) => [l.id, l]));
        hits = matches.map((m) => ({ listing: byId.get(m.id)!, reason_en: m.reason_en, reason_ar: m.reason_ar }));
        mode = 'ai';
      }
    } catch (e) {
      console.error('AI search failed, falling back to keyword search', e);
    }
  }
  if (mode === 'keyword') hits = keywordSearch(q, listings).map((listing) => ({ listing }));

  // Local, independent sellers always come first; mainstream places are a secondary layer.
  const local = hits.filter((h) => h.listing.kind === 'local');
  let alsoNearby = hits.filter((h) => h.listing.kind === 'mainstream');
  // Searches should never come back empty: fill the secondary layer with mainstream places.
  if (!local.length && !alsoNearby.length) {
    alsoNearby = listings.filter((l) => l.kind === 'mainstream').slice(0, 3).map((listing) => ({ listing }));
  }
  const out = (h: SearchHit) => ({ ...h, listing: publicListing(h.listing) });
  return Response.json({ mode, local: local.map(out), alsoNearby: alsoNearby.map(out) } satisfies SearchResponse);
}

import { createClient, type SupabaseClient } from '@supabase/supabase-js';

import { SEED_LISTINGS } from '@/data/seed';
import type { Listing, ListingDraft, StatsResponse, TrackEvent } from '@/data/types';

/**
 * Data access. Uses Supabase when SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are set,
 * otherwise an in-memory store seeded with the researched listings in src/data/seed.ts
 * (good for local dev and demos: edits and counts reset when the server restarts).
 */
export interface Store {
  listListings(opts?: { includeInactive?: boolean }): Promise<Listing[]>;
  getListing(id: string): Promise<Listing | null>;
  upsertListing(input: ListingDraft & { id?: string }): Promise<Listing>;
  track(event: TrackEvent): Promise<void>;
  stats(): Promise<StatsResponse>;
}

type StoredEvent = TrackEvent & { created_at: string };

function slugify(s: string) {
  return (
    s
      .toLowerCase()
      .replace(/\(.*?\)/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 40) || 'listing'
  );
}

function computeStats(listings: Listing[], events: StoredEvent[]): StatsResponse {
  const byId = new Map(listings.map((l) => [l.id, l]));
  const per = new Map<string, { views: number; whatsapp_taps: number }>();
  const sessions = new Set<string>();
  let searches = 0;
  let taps = 0;
  let localTaps = 0;
  for (const e of events) {
    sessions.add(e.session_id);
    if (e.type === 'search') searches++;
    if (!e.listing_id) continue;
    const row = per.get(e.listing_id) ?? { views: 0, whatsapp_taps: 0 };
    if (e.type === 'listing_view') row.views++;
    // A contact is a WhatsApp chat or a phone call started from the app.
    if (e.type === 'whatsapp_tap' || e.type === 'call_tap') {
      row.whatsapp_taps++;
      taps++;
      if (byId.get(e.listing_id)?.kind === 'local') localTaps++;
    }
    per.set(e.listing_id, row);
  }
  return {
    visitors: sessions.size,
    searches,
    whatsapp_taps: taps,
    local_taps: localTaps,
    perListing: listings
      .map((l) => ({
        listing_id: l.id,
        name_en: l.name_en,
        kind: l.kind,
        views: per.get(l.id)?.views ?? 0,
        whatsapp_taps: per.get(l.id)?.whatsapp_taps ?? 0,
      }))
      .sort((a, b) => b.whatsapp_taps - a.whatsapp_taps || b.views - a.views),
  };
}

class MemoryStore implements Store {
  private g = globalThis as unknown as { __hayyak?: { seed: Listing[]; listings: Listing[]; events: StoredEvent[] } };
  private get db() {
    const held = this.g.__hayyak;
    // The dev server keeps this object between reloads; when seed.ts changes, start again from the new listings (counts are kept).
    if (!held || held.seed !== SEED_LISTINGS) this.g.__hayyak = { seed: SEED_LISTINGS, listings: [...SEED_LISTINGS], events: held?.events ?? [] };
    return this.g.__hayyak!;
  }
  async listListings(opts?: { includeInactive?: boolean }) {
    return this.db.listings.filter((l) => opts?.includeInactive || l.active);
  }
  async getListing(id: string) {
    return this.db.listings.find((l) => l.id === id) ?? null;
  }
  async upsertListing(input: ListingDraft & { id?: string }) {
    const id = input.id || `${slugify(input.name_en)}-${Date.now().toString(36)}`;
    const listing: Listing = { ...input, id, created_at: new Date().toISOString() };
    const i = this.db.listings.findIndex((l) => l.id === id);
    if (i >= 0) this.db.listings[i] = listing;
    else this.db.listings.unshift(listing);
    return listing;
  }
  async track(event: TrackEvent) {
    this.db.events.push({ ...event, created_at: new Date().toISOString() });
  }
  async stats() {
    return computeStats(this.db.listings, this.db.events);
  }
}

class SupabaseStore implements Store {
  constructor(private sb: SupabaseClient) {}
  async listListings(opts?: { includeInactive?: boolean }) {
    let q = this.sb.from('listings').select('*').order('created_at', { ascending: false });
    if (!opts?.includeInactive) q = q.eq('active', true);
    const { data, error } = await q;
    if (error) throw error;
    return data as Listing[];
  }
  async getListing(id: string) {
    const { data, error } = await this.sb.from('listings').select('*').eq('id', id).maybeSingle();
    if (error) throw error;
    return data as Listing | null;
  }
  async upsertListing(input: ListingDraft & { id?: string }) {
    const id = input.id || `${slugify(input.name_en)}-${Date.now().toString(36)}`;
    const { data, error } = await this.sb
      .from('listings')
      .upsert({ ...input, id })
      .select()
      .single();
    if (error) throw error;
    return data as Listing;
  }
  async track(event: TrackEvent) {
    const { error } = await this.sb.from('events').insert({
      type: event.type,
      listing_id: event.listing_id ?? null,
      query: event.query?.slice(0, 500) ?? null,
      session_id: event.session_id.slice(0, 64),
      lang: event.lang ?? null,
    });
    if (error) throw error;
  }
  async stats() {
    const listings = await this.listListings({ includeInactive: true });
    // Fine for festival-scale volumes (tens of thousands of rows). Move to a SQL view if it grows.
    const events: StoredEvent[] = [];
    const page = 1000;
    for (let from = 0; ; from += page) {
      const { data, error } = await this.sb
        .from('events')
        .select('type, listing_id, session_id, created_at')
        .range(from, from + page - 1);
      if (error) throw error;
      events.push(...(data as StoredEvent[]));
      if (!data || data.length < page) break;
    }
    return computeStats(listings, events);
  }
}

let store: Store | undefined;
export function getStore(): Store {
  if (store) return store;
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  store = url && key ? new SupabaseStore(createClient(url, key, { auth: { persistSession: false } })) : new MemoryStore();
  return store;
}

import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';

import type { Listing } from '@/data/types';
import { api } from './api';

/**
 * One shared copy of the listings for every screen.
 * The last answer is kept on the device, so the app opens instantly on a return visit
 * and still shows sellers when the signal drops out in the dunes.
 */
const KEY = 'hayyak.listings.v1';
const FRESH_FOR = 60_000;

type Snapshot = {
  /** Active listings, or null until the first answer arrives (saved copy or network). */
  all: Listing[] | null;
  status: 'loading' | 'ready' | 'error';
  /** Showing the saved copy because the last refresh failed. */
  stale: boolean;
};

const EMPTY: Snapshot = { all: null, status: 'loading', stale: false };
let snap: Snapshot = EMPTY;
const subs = new Set<() => void>();
let started = false;
let inflight: Promise<void> | null = null;
let fetchedAt = 0;

function emit(next: Partial<Snapshot>) {
  snap = { ...snap, ...next };
  subs.forEach((f) => f());
}

export function refreshListings(): Promise<void> {
  inflight ??= api
    .listings()
    .then((r) => {
      fetchedAt = Date.now();
      emit({ all: r.listings, status: 'ready', stale: false });
      AsyncStorage.setItem(KEY, JSON.stringify(r.listings)).catch(() => {});
    })
    .catch(() => emit(snap.all ? { stale: true } : { status: 'error' }))
    .finally(() => {
      inflight = null;
    });
  return inflight;
}

function start() {
  if (started) return;
  started = true;
  AsyncStorage.getItem(KEY)
    .then((raw) => {
      const saved: unknown = raw ? JSON.parse(raw) : null;
      // The network may already have answered, or failed: only fill a gap, never overwrite fresh data.
      if (Array.isArray(saved) && !snap.all) emit({ all: saved as Listing[], status: 'ready', stale: snap.status === 'error' });
    })
    .catch(() => {});
  refreshListings();
  AppState.addEventListener('change', (state) => {
    if (state === 'active' && Date.now() - fetchedAt > FRESH_FOR) refreshListings();
  });
}

function subscribe(f: () => void) {
  subs.add(f);
  start();
  return () => {
    subs.delete(f);
  };
}

export function useListings() {
  const s = useSyncExternalStore(subscribe, () => snap, () => EMPTY);
  const locals = useMemo(() => s.all?.filter((l) => l.kind === 'local') ?? [], [s.all]);
  return { ...s, locals, refresh: refreshListings };
}

/** A single listing: instant from the shared copy when we have it, then confirmed with the server. */
export function useListing(id: string) {
  const { all, status } = useListings();
  const cached = all?.find((l) => l.id === id);
  const [answer, setAnswer] = useState<{ id: string; listing: Listing | null } | null>(null);
  useEffect(() => {
    let cancelled = false;
    api
      .listing(id)
      .then((r) => !cancelled && setAnswer({ id, listing: r.listing }))
      .catch(() => !cancelled && setAnswer({ id, listing: null }));
    return () => {
      cancelled = true;
    };
  }, [id]);
  const fresh = answer?.id === id ? answer.listing : undefined;
  const listing = fresh ?? cached ?? null;
  // Not found only once both the server and the shared copy have had their say.
  const missing = !listing && fresh === null && status !== 'loading';
  return { listing, missing };
}

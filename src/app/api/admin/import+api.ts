import { SEED_LISTINGS } from '@/data/seed';
import { isAdmin, unauthorized } from '@/server/auth';
import { getStore } from '@/server/store';

/**
 * Copies the researched listings in src/data/seed.ts into the database.
 * Only adds the ones that are missing, so the team's edits to existing listings are kept.
 */
export async function POST(request: Request) {
  if (!isAdmin(request)) return unauthorized();
  const store = getStore();
  let added = 0;
  for (const { id, created_at: _created, ...draft } of SEED_LISTINGS) {
    if (await store.getListing(id)) continue;
    await store.upsertListing({ ...draft, id });
    added++;
  }
  return Response.json({ added, total: SEED_LISTINGS.length });
}

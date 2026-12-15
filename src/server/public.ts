import { SHOW_UNCLEARED_PHOTOS } from '@/data/photos';
import type { Listing } from '@/data/types';

/**
 * What the public API sends for a listing. A business photo the team has no permission for yet
 * stays on the server in published builds (see SHOW_UNCLEARED_PHOTOS), so it is never sent out.
 */
export function publicListing(l: Listing): Listing {
  if (!l.owner_photo_url || l.photo_permission || SHOW_UNCLEARED_PHOTOS) return l;
  const { owner_photo_url: _held, ...rest } = l;
  return rest;
}

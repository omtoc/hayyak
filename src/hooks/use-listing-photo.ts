import { useState } from 'react';

import { photoChain, type PhotoFields } from '@/data/photos';

/**
 * The listing's photo, and what kind it is. When a photo fails to load, onError moves on to the
 * next choice (business photo, then licensed photo, then stock photo), so a card is never left blank.
 */
export function useListingPhoto(listing: PhotoFields) {
  const chain = photoChain(listing);
  const key = `${listing.id}|${chain.map((c) => c.kind).join()}`;
  const [failed, setFailed] = useState({ key: '', count: 0 });
  const index = Math.min(failed.key === key ? failed.count : 0, chain.length - 1);
  const onError = () => {
    if (index < chain.length - 1) setFailed({ key, count: index + 1 });
  };
  return { ...chain[index], onError };
}

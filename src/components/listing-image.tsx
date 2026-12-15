import { Image, type ImageProps } from 'expo-image';

import type { PhotoFields } from '@/data/photos';
import { useListingPhoto } from '@/hooks/use-listing-photo';

type Props = Omit<ImageProps, 'source' | 'onError'> & { listing: PhotoFields };

/** A listing's photo that falls back to the next choice if it cannot be loaded. */
export function ListingImage({ listing, ...rest }: Props) {
  const { source, onError } = useListingPhoto(listing);
  return <Image {...rest} source={source} onError={onError} />;
}

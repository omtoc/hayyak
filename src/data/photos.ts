import type { CategoryId, Listing } from './types';

/** A bundled asset (require) or a remote photo. */
export type Photo = number | { uri: string };

/**
 * Bundled stock photos (Open Images / Flickr, CC BY 2.0, credits in assets/photos/CREDITS.md).
 * They illustrate what a place sells; they are not photos of the businesses.
 * A listing's own photo_url always wins.
 */
export const PHOTOS = {
  heroDunes: require('@/assets/photos/dunes-29.jpg'),
  heroSunset: require('@/assets/photos/dunes-20.jpg'),
  rice: require('@/assets/photos/food-35.jpg'),
  bread: require('@/assets/photos/food-19.jpg'),
  grill: require('@/assets/photos/food-29.jpg'),
  dates: require('@/assets/photos/datepalm-4.jpg'),
  palms: require('@/assets/photos/datepalm-16.jpg'),
  honey: require('@/assets/photos/honey-15.jpg'),
  campfire: require('@/assets/photos/camp-27.jpg'),
  nightfire: require('@/assets/photos/camp-11.jpg'),
  weave: require('@/assets/photos/weave-16.jpg'),
  carpet: require('@/assets/photos/weave-0.jpg'),
  falcon: require('@/assets/photos/falcon-24.jpg'),
  coffee: require('@/assets/photos/coffee-31.jpg'),
  camelRide: require('@/assets/photos/camel-33.jpg'),
} satisfies Record<string, Photo>;

export const CATEGORY_PHOTO: Record<CategoryId, Photo> = {
  food: PHOTOS.rice,
  farms: PHOTOS.palms,
  experiences: PHOTOS.camelRide,
  camp: PHOTOS.campfire,
  souvenirs: PHOTOS.carpet,
};

/** First matching search tag decides the picture; a few themes alternate between two photos so neighbours differ. */
const THEMES: [RegExp, Photo[]][] = [
  [/^(honey|beekeeping)$/, [PHOTOS.honey]],
  [/^(coffee|karak|tea|cafe)$/, [PHOTOS.coffee]],
  [/^(bakery|bread|pastries|manakish|pancakes|grocery)$/, [PHOTOS.bread]],
  [/^(grill|burger|burgers|bbq|kebab|fast food)$/, [PHOTOS.grill]],
  [/^(mandi|biryani|rice|kabsa|harees|emirati|pulao|madfoon)$/, [PHOTOS.rice]],
  [/^(dates|maamoul|gift box)$/, [PHOTOS.dates, PHOTOS.palms]],
  [/^(farm|figs|vegetables)$/, [PHOTOS.palms]],
  [/^(glamping|hotel|resort|farm stay)$/, [PHOTOS.nightfire, PHOTOS.heroSunset]],
  [/^(camping|tents|caravan|camp supplies)$/, [PHOTOS.campfire, PHOTOS.nightfire]],
  [/^(safari|camel|dune bashing)$/, [PHOTOS.camelRide]],
  [/^(atv|tyres|tyre repair|recovery)$/, [PHOTOS.heroDunes, PHOTOS.heroSunset]],
  [/^(falcon|falconry)$/, [PHOTOS.falcon]],
  [/^(sadu|weaving|crafts)$/, [PHOTOS.weave, PHOTOS.carpet]],
];

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

/**
 * Business photos the team has not yet been given permission for appear only while developing,
 * or in a build made with EXPO_PUBLIC_SHOW_UNCLEARED_PHOTOS=1. A normal published build leaves them out.
 */
export const SHOW_UNCLEARED_PHOTOS = __DEV__ || process.env.EXPO_PUBLIC_SHOW_UNCLEARED_PHOTOS === '1';

export type PhotoFields = Pick<Listing, 'id' | 'category' | 'photo_url' | 'tags' | 'owner_photo_url' | 'photo_permission'>;
export type PhotoKind = 'owner' | 'licensed' | 'stock';

/** A bundled stock photo that fits what the listing offers, or its category's photo. */
function stockPhoto(l: PhotoFields): Photo {
  for (const tag of l.tags ?? []) {
    const theme = THEMES.find(([re]) => re.test(tag.toLowerCase()));
    if (theme) return theme[1][hash(l.id) % theme[1].length];
  }
  return CATEGORY_PHOTO[l.category];
}

/**
 * The photos a listing can show, best first: the business's own, then a credited licensed photo,
 * then a bundled stock photo. If one fails to load (an expired link, a server refusing), the next is used.
 */
export function photoChain(l: PhotoFields): { kind: PhotoKind; source: Photo }[] {
  const chain: { kind: PhotoKind; source: Photo }[] = [];
  if (l.owner_photo_url && (l.photo_permission || SHOW_UNCLEARED_PHOTOS)) chain.push({ kind: 'owner', source: { uri: l.owner_photo_url } });
  if (l.photo_url) chain.push({ kind: 'licensed', source: { uri: l.photo_url } });
  chain.push({ kind: 'stock', source: stockPhoto(l) });
  return chain;
}

/** Which photo a listing shows first. */
export function photoKind(l: PhotoFields): PhotoKind {
  return photoChain(l)[0].kind;
}

export function listingPhoto(l: PhotoFields): Photo {
  return photoChain(l)[0].source;
}

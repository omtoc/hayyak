import { categoryById } from './categories';
import type { Listing } from './types';

/** A short "what is this place" label, read from the first search tag that names a type. */
const TYPES: [RegExp, string, string][] = [
  [/^(coffee|speciality coffee|specialty coffee)$/, 'Coffee shop', 'مقهى'],
  [/^(karak|tea)$/, 'Karak and tea', 'كرك وشاي'],
  [/^cafeteria$/, 'Cafeteria', 'كافتيريا'],
  [/^(bakery|bread|pastries|manakish)$/, 'Bakery', 'مخبز'],
  [/^(pancakes|dessert|desserts|sweets|ice cream|acai|cake)$/, 'Desserts', 'حلويات'],
  [/^(grill|kebab|bbq)$/, 'Grill', 'مشويات'],
  [/^(burger|fast food|pizza)$/, 'Fast food', 'وجبات سريعة'],
  [/^(mandi|madfoon|kabsa|biryani|pulao)$/, 'Rice and mandi', 'مندي ورز'],
  [/^(emirati|harees|luqaimat)$/, 'Emirati food', 'أكل إماراتي'],
  [/^(pakistani|afghan|dhaba)$/, 'Pakistani and Afghan', 'باكستاني وأفغاني'],
  [/^(indian|kerala|keralan|vegetarian)$/, 'Indian', 'هندي'],
  [/^(shawarma|syrian|lebanese|levantine)$/, 'Shawarma and Levantine', 'شاورما وشامي'],
  [/^(seafood|fish)$/, 'Seafood', 'مأكولات بحرية'],
  [/^(wok|asian|thai)$/, 'Asian', 'آسيوي'],
  [/^(dates|gift box)$/, 'Dates', 'تمور'],
  [/^(honey|beekeeping)$/, 'Honey', 'عسل'],
  [/^(figs|farm)$/, 'Farm produce', 'منتجات مزارع'],
  [/^(perfume|oud|bukhoor)$/, 'Perfume and oud', 'عطور وعود'],
  [/^(camping|camp supplies|hunting)$/, 'Camping gear', 'أدوات تخييم'],
  [/^caravan$/, 'Caravan rental', 'تأجير كرفانات'],
  [/^(tents|bait al shaar)$/, 'Tent rental', 'تأجير خيام'],
  [/^(tyres|tyre repair)$/, 'Tyres', 'إطارات'],
  [/^(grocery|supermarket|hypermarket)$/, 'Groceries', 'مواد غذائية'],
  [/^glamping$/, 'Glamping', 'تخييم فاخر'],
  [/^(farm stay|homestay)$/, 'Farm stay', 'إقامة في مزرعة'],
  [/^(hotel|resort)$/, 'Hotel', 'فندق'],
  [/^(safari|dune bashing)$/, 'Desert safari', 'سفاري'],
  [/^(atv|quad bike)$/, 'Quad bikes', 'دراجات رباعية'],
  [/^(museum|wildlife)$/, 'Landmark', 'معلم'],
  [/^(restaurant|dinner|lunch)$/, 'Restaurant', 'مطعم'],
];

export function typeLabel(l: Pick<Listing, 'tags' | 'category'>): { en: string; ar: string } {
  for (const tag of l.tags ?? []) {
    const hit = TYPES.find(([re]) => re.test(tag.toLowerCase()));
    if (hit) return { en: hit[1], ar: hit[2] };
  }
  const c = categoryById(l.category);
  return { en: c.en, ar: c.ar };
}

/** "About AED 1–50 a person" → "AED 1–50"; other price notes are too long for a card. */
export function shortPrice(l: Pick<Listing, 'price_note_en' | 'price_note_ar'>, ar: boolean) {
  if (ar) {
    const m = l.price_note_ar?.match(/^حوالي ([\d,.–]+) درهم للشخص$/);
    return m ? `${m[1]} درهم` : undefined;
  }
  const m = l.price_note_en?.match(/^About (AED [\d,.–]+) a person$/);
  return m ? m[1] : undefined;
}

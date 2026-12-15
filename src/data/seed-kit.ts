import type { CategoryId, Listing, ListingKind } from './types';

/** Helpers shared by the researched listing files (seed.ts and seed-dhafra.ts). */
export const CHECKED = '2026-12-14';

export type Place = { en: string; ar: string };
export const MEZ: Place = { en: "Mezaira'a, Liwa", ar: 'مزيرعة، ليوا' };
export const JIF: Place = { en: 'Jiffin, Liwa', ar: 'الجفن، ليوا' };
export const MOREEB: Place = { en: 'Tal Moreeb, Liwa', ar: 'تل مرعب، ليوا' };
export const SEIH: Place = { en: 'Seih Al Khair, Liwa', ar: 'سيح الخير، ليوا' };
export const HAMEEM: Place = { en: 'Hameem, Liwa', ar: 'حميم، ليوا' };
export const MZ: Place = { en: 'Madinat Zayed', ar: 'مدينة زايد' };
export const MZ_IND: Place = { en: 'Industrial area, Madinat Zayed', ar: 'المنطقة الصناعية، مدينة زايد' };
export const WEST_MEZ: Place = { en: "West of Mezaira'a, Liwa", ar: 'غرب مزيرعة، ليوا' };

const DAY_AR: Record<string, string> = { Mon: 'الإثنين', Tue: 'الثلاثاء', Wed: 'الأربعاء', Thu: 'الخميس', Fri: 'الجمعة', Sat: 'السبت', Sun: 'الأحد' };

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/** "6 AM" → 360, "11:30 PM" → 1410, "midnight" → 1440, "noon" → 720. */
function toMinutes(s: string) {
  const t = s.trim();
  if (t === 'midnight') return 1440;
  if (t === 'noon') return 720;
  const m = t.match(/^(\d{1,2})(?::(\d{2}))? (AM|PM)$/);
  if (!m) return null;
  return ((+m[1] % 12) + (m[3] === 'PM' ? 12 : 0)) * 60 + (m[2] ? +m[2] : 0);
}

/** "Daily" → every day; "Sat–Thu" wraps round the week. */
function dayList(spec: string) {
  if (spec === 'Daily') return [0, 1, 2, 3, 4, 5, 6];
  const [a, b] = spec.split('–');
  const i = DAYS.indexOf(a);
  const j = b ? DAYS.indexOf(b) : i;
  if (i < 0 || j < 0) return null;
  const out: number[] = [];
  for (let k = i; ; k = (k + 1) % 7) {
    out.push(k);
    if (k === j) return out;
  }
}

function timeRange(spec: string): [number, number] | 'closed' | null {
  if (/^closed$/i.test(spec)) return 'closed';
  if (/^(open )?24 hours$/i.test(spec)) return [0, 1440];
  const [a, b] = spec.split('–');
  const s = a && toMinutes(a);
  const e = b && toMinutes(b);
  if (s == null || e == null || s === '' || e === '') return null;
  const start = s === 1440 ? 0 : s;
  return [start, e <= start ? e + 1440 : e];
}

/**
 * Turns the English hours line into the machine-readable schedule (see Listing.schedule).
 * Lines in another shape ("Check-in from 4 PM…") give no schedule, and the app then shows no open/closed badge.
 */
function scheduleOf(en: string): string | undefined {
  if (en === 'Open 24 hours') return Array(7).fill('0-1440').join('|');
  const notes: string[] = [];
  const main = en.replace(/\(([^)]*)\)/g, (_, note: string) => (notes.push(note), '')).trim();
  const week: ([number, number][] | null)[] = Array(7).fill(null);
  for (const clause of main.split(';').map((c) => c.trim()).filter(Boolean)) {
    const m = clause.match(/^(Daily|[A-Z][a-z]{2}(?:–[A-Z][a-z]{2})?) (.+)$/);
    const days = m && dayList(m[1]);
    const range = m && timeRange(m[2]);
    if (!days || !range) return undefined;
    for (const d of days) week[d] = range === 'closed' ? [] : [[range[0], range[1]]];
  }
  // "(Sun until 10:30 PM)", "(Mon–Tue from 10 AM)"; a midday break is ignored.
  for (const note of notes) {
    const m = note.match(/^([A-Z][a-z]{2}(?:–[A-Z][a-z]{2})?) (until|from) (.+)$/);
    const days = m && dayList(m[1]);
    const t = m && toMinutes(m[3]);
    if (!m || !days || t == null) continue;
    for (const d of days) {
      const r = week[d]?.[0];
      if (!r) continue;
      if (m[2] === 'from') r[0] = t;
      else r[1] = t <= r[0] ? t + 1440 : t;
    }
  }
  if (week.some((d) => d === null)) return undefined;
  return week.map((d) => d!.map(([s, e]) => `${s}-${e}`).join(',')).join('|');
}

/** Opening hours in English, and the same in Arabic unless an Arabic version is given. */
export function hours(en: string, ar?: string) {
  return {
    schedule: scheduleOf(en),
    hours_en: en,
    hours_ar:
      ar ??
      en
        .replace(/Open 24 hours/g, 'مفتوح 24 ساعة')
        .replace(/24 hours/g, '24 ساعة')
        .replace(/Daily/g, 'يوميًا')
        .replace(/\b(Mon|Tue|Wed|Thu|Fri|Sat|Sun)\b/g, (d) => DAY_AR[d])
        .replace(/[Cc]losed/g, 'مغلق')
        .replace(/ until /g, ' حتى ')
        .replace(/ from /g, ' من ')
        .replace(/midnight/g, 'منتصف الليل')
        .replace(/noon/g, '12 ظهرًا')
        .replace(/ AM/g, ' ص')
        .replace(/ PM/g, ' م')
        .replace(/;/g, '؛'),
  };
}

/** Google's typical spend per person. */
export const perPerson = (range: string) => ({ price_note_en: `About AED ${range} a person`, price_note_ar: `حوالي ${range} درهم للشخص` });

/** The business offers delivery in town; whether it reaches a desert camp is for the visitor to ask. */
export const DELIVERS = {
  delivery_areas_en: 'Offers delivery. Ask whether they reach your camp.',
  delivery_areas_ar: 'يوفر التوصيل. اسأل إن كان يصل إلى مخيمك.',
};

/** 02 882 2678 → 97128822678 */
const intl = (n: string) => {
  const d = n.replace(/\D/g, '');
  return d.startsWith('971') ? d : `971${d.replace(/^0/, '')}`;
};

type Input = {
  id: string;
  category: CategoryId;
  kind?: ListingKind;
  name: [string, string];
  about: [string, string];
  area: Place;
  offers: [string[], string[]];
  /** Public phone number as published. Mobile numbers (05x) are also used for WhatsApp. */
  tel?: string;
  /** WhatsApp number, when it differs from the phone or the business says a landline takes WhatsApp. */
  wa?: string;
  /** Google Maps place id (cid). */
  cid: string;
  at: [number, number];
  tags: string[];
} & Partial<Pick<Listing, 'price_note_en' | 'price_note_ar' | 'hours_en' | 'hours_ar' | 'schedule' | 'delivery_areas_en' | 'delivery_areas_ar' | 'website' | 'instagram' | 'delivers_to_camps'>>;

export function biz({ id, category, kind = 'local', name, about, area, offers, tel, wa, cid, at, tags, ...rest }: Input): Listing {
  const phone = tel ? intl(tel) : undefined;
  return {
    id,
    kind,
    category,
    name_en: name[0],
    name_ar: name[1],
    description_en: about[0],
    description_ar: about[1],
    area_en: area.en,
    area_ar: area.ar,
    offers_en: offers[0],
    offers_ar: offers[1],
    delivers_to_camps: false,
    ...rest,
    whatsapp: wa ? intl(wa) : phone?.startsWith('9715') ? phone : '',
    phone,
    maps_url: `https://www.google.com/maps?cid=${cid}`,
    tags,
    lat: at[0],
    lng: at[1],
    active: true,
    verified: false,
    checked_at: CHECKED,
  };
}


/** Places beyond Liwa. */
export const GHAYATHI: Place = { en: 'Ghayathi', ar: 'غياثي' };
export const RUWAIS: Place = { en: 'Ruwais (Al Dhannah City)', ar: 'الرويس (مدينة الظنة)' };
export const MIRFA: Place = { en: 'Mirfa', ar: 'المرفأ' };
export const SILA: Place = { en: 'Al Sila', ar: 'السلع' };

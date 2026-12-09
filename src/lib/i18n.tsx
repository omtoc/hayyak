import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Platform } from 'react-native';

export type Lang = 'en' | 'ar';

const STRINGS = {
  en: {
    appName: 'Hayyak',
    tagline: 'Local food, farms and experiences in Al Dhafra, straight from the families who make them.',
    searchPlaceholder: 'e.g. Emirati breakfast for 6, we\'re camping near Moreeb',
    search: 'Search',
    browse: 'Browse',
    examples: 'Try',
    localSellers: 'Local sellers',
    alsoNearby: 'Also nearby',
    noResults: 'No local match yet. Try other words or browse a category.',
    deliversToCamps: 'Delivers to camps',
    orderOnWhatsApp: 'Order on WhatsApp',
    offers: 'What they offer',
    price: 'Prices',
    hours: 'Hours',
    deliveryAreas: 'Delivery',
    area: 'Area',
    updateListing: 'Is this your business? Update your listing',
    sample: 'Demo listing',
    localBadge: 'Local family business',
    back: 'Back',
    searching: 'Finding local options…',
    aiNote: 'Matched by AI from our local listings',
    waMessage: (name: string) => `Hello ${name}, I found you on Hayyak. I'd like to order / book: `,
    waUpdate: (name: string) => `Hello Hayyak team, I'd like to update my listing: ${name}`,
    impact: 'Impact so far',
    visitors: 'Visitors',
    searches: 'Searches',
    taps: 'WhatsApp orders sent to local sellers',
    sellersReached: 'Local sellers contacted',
    error: 'Something went wrong. Please try again.',
  },
  ar: {
    appName: 'حيّاك',
    tagline: 'أكل ومزارع وتجارب محلية في الظفرة، مباشرة من العائلات التي تصنعها.',
    searchPlaceholder: 'مثلًا: فطور إماراتي لـ٦ أشخاص، مخيمين قرب مرعب',
    search: 'ابحث',
    browse: 'تصفح',
    examples: 'جرّب',
    localSellers: 'بائعون محليون',
    alsoNearby: 'أماكن أخرى قريبة',
    noResults: 'ما في نتيجة محلية بعد. جرّب كلمات أخرى أو تصفح الأقسام.',
    deliversToCamps: 'يوصّل للمخيمات',
    orderOnWhatsApp: 'اطلب عبر واتساب',
    offers: 'ماذا يقدمون',
    price: 'الأسعار',
    hours: 'الأوقات',
    deliveryAreas: 'التوصيل',
    area: 'المنطقة',
    updateListing: 'هل هذا مشروعك؟ حدّث بياناتك',
    sample: 'إعلان تجريبي',
    localBadge: 'مشروع عائلي محلي',
    back: 'رجوع',
    searching: 'نبحث عن خيارات محلية…',
    aiNote: 'اختيار بالذكاء الاصطناعي من البائعين المحليين',
    waMessage: (name: string) => `السلام عليكم ${name}، وجدتكم في تطبيق حيّاك. أرغب في طلب / حجز: `,
    waUpdate: (name: string) => `السلام عليكم فريق حيّاك، أرغب في تحديث إعلاني: ${name}`,
    impact: 'الأثر حتى الآن',
    visitors: 'زوار',
    searches: 'عمليات بحث',
    taps: 'طلبات واتساب للبائعين المحليين',
    sellersReached: 'بائعون محليون تم التواصل معهم',
    error: 'حدث خطأ. حاول مرة أخرى.',
  },
} as const;

export type Strings = (typeof STRINGS)['en'];

type Ctx = { lang: Lang; t: Strings; isRTL: boolean; setLang: (l: Lang) => void; pick: <T>(en: T, ar: T | undefined) => T };
const I18nContext = createContext<Ctx | null>(null);

function initialLang(): Lang {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    const saved = window.localStorage?.getItem('hayyak.lang');
    if (saved === 'ar' || saved === 'en') return saved;
    if (navigator.language?.startsWith('ar')) return 'ar';
  }
  return 'en';
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>('en');
  // Read the saved/browser language after mount so server and client render the same first frame.
  useEffect(() => setLang(initialLang()), []);
  useEffect(() => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      document.documentElement.lang = lang;
      document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
      window.localStorage?.setItem('hayyak.lang', lang);
    }
  }, [lang]);
  const value = useMemo<Ctx>(
    () => ({
      lang,
      t: STRINGS[lang] as Strings,
      isRTL: lang === 'ar',
      setLang,
      pick: (en, ar) => (lang === 'ar' && ar !== undefined && ar !== '' ? ar : en),
    }),
    [lang],
  );
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside I18nProvider');
  return ctx;
}

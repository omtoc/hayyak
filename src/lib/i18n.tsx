import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useMemo, useSyncExternalStore, type ReactNode } from 'react';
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
    updateListing: 'Is this your business? Confirm, update or remove it',
    sample: 'Demo listing',
    localBadge: 'Local business',
    back: 'Back',
    searching: 'Finding local options…',
    aiNote: 'Matched by AI from our local listings',
    waMessage: (name: string) => `Hello ${name}, I found you on Hayyak. I'd like to order / book: `,
    waUpdate: (name: string) => `Hello Hayyak team, I'd like to update my listing: ${name}`,
    impact: 'Impact so far',
    visitors: 'Visitors',
    searches: 'Searches',
    taps: 'Times visitors contacted a local business',
    sellersReached: 'Local businesses contacted',
    error: 'Something went wrong. Please try again.',
    home: 'Home',
    ask: 'Ask',
    saved: 'Saved',
    localFamilies: 'Local businesses',
    sellersIn: (n: number) => `${n} places in Al Dhafra`,
    heroTitle: 'Taste Liwa,\nstraight from\nthe farm',
    order: 'Order',
    skip: 'Skip',
    save: 'Save',
    share: 'Share',
    upNext: 'Up next',
    allSeen: 'You\'ve seen them all',
    startOver: 'Start over',
    askTitle: 'Ask Hayyak',
    askHint: 'Tell me what you\'re after, where you\'re staying and for how many. I only suggest real places in Al Dhafra.',
    askPlaceholder: 'Ask for food, dates, camps…',
    answersFrom: 'Answers from',
    localSellersCount: (n: number) => `${n} local businesses`,
    aiFound: (n: number) => (n === 1 ? 'I found 1 local business for that.' : `I found ${n} local businesses for that.`),
    aiNone: 'I couldn\'t find a local match. Try different words, or browse a category.',
    localFirst: 'Local sellers first',
    openChatWith: (name: string) => `Open chat with ${name}`,
    savedTitle: 'Saved',
    savedEmptyTitle: 'Nothing saved yet',
    savedEmpty: 'Tap the bookmark on any place to keep it here. Saved on this device only.',
    browseHome: 'Discover places',
    priceLabel: 'Price',
    typeLabel: 'Type',
    deliversLabel: 'Delivers',
    camps: 'Camps',
    pickup: 'Pick-up',
    ordersLabel: 'Orders',
    whatsapp: 'WhatsApp',
    about: 'About',
    details: 'Details',
    directions: 'Directions',
    seeAll: 'See all',
    categories: 'Explore by type',
    askCta: 'Not sure what you want? Ask in your own words.',
    impactNote: 'Live counts from this app. Every order goes straight to the business on WhatsApp or by phone, with no commission.',
    demo: 'Demo',
    photoCredit: 'Photos: the businesses’ own where they have allowed it, otherwise credited, freely licensed photos from Flickr and Wikimedia Commons.',
    shareText: (name: string) => `${name} on Hayyak`,
    stageTitle: 'Order straight from the families of Al Dhafra',
    stagePointAsk: 'Ask in your own words, in Arabic or English',
    stagePointLocal: 'Local businesses always come first',
    stagePointOrder: 'One tap opens WhatsApp or a call with the business. No commission.',
    stageHint: 'Made for phones. Open this page on yours.',
    stageDemoTitle: 'This is a web demo',
    stageDemoHeading: 'Web demo',
    gateBody: 'Hayyak is built as a native mobile app. This page is a simpler web demo so you can try it quickly. For the best experience, we advise you to use the native mobile app.',
    gateButton: 'I understand',
    stageDemoBody: 'Hayyak is a mobile app. For the real experience, open this page on your phone or run the native app from our code.',
    savedToast: 'Saved',
    removedToast: 'Removed from saved',
    undo: 'Undo',
    linkCopied: 'Link copied',
    retry: 'Try again',
    offline: 'Showing the last saved list. You seem to be offline.',
    loadError: 'We couldn\'t load the sellers.',
    notFound: 'This place is no longer listed.',
    backHome: 'Back to home',
    emptyCategory: 'No local businesses here yet.',
    emptyCategoryHint: 'Know one? Tell us and we\'ll add them.',
    suggest: 'Suggest a business',
    waSuggest: (category: string) => `Hello Hayyak team, I'd like to suggest a local business for ${category}: `,
    savedCount: (n: number) => (n === 1 ? '1 place kept for later' : `${n} places kept for later`),
    newChat: 'New chat',
    thinking: ['Reading the local listings…', 'Matching your request…', 'Checking who delivers…'],
    live: 'Live',
    localShare: (pct: number) => `${pct}% of contacts went to local businesses`,
    localShareNote: 'Local businesses are always shown first. Chains and hotels only appear underneath.',
    howWeCount: 'How we count',
    howWeCountBody: 'A visitor is one app session. A contact is counted each time someone opens WhatsApp or starts a call with a business from Hayyak. We store no names or phone numbers.',
    fromMoreeb: 'Tal Moreeb',
    km: (n: number) => `${n} km`,
    orderFromName: (name: string) => `Order from ${name}`,
    moreFamilies: 'More local businesses',
    all: 'All',
    orderTitle: 'Your order',
    orderFrom: (name: string) => `From ${name}`,
    whatLabel: 'What would you like?',
    peopleLabel: 'For how many?',
    whenLabel: 'When?',
    today: 'Today',
    tomorrow: 'Tomorrow',
    anotherDay: 'Another day',
    whereLabel: 'How do you want it?',
    pickUpOpt: 'I\'ll pick it up',
    deliverOpt: 'Deliver to me',
    noteLabel: 'Anything else?',
    notePlaceholder: 'Allergies, camp name, a landmark…',
    previewLabel: 'Your message',
    sendOnWhatsApp: 'Send on WhatsApp',
    orderSent: 'WhatsApp opened. Send the message to place your order.',
    demoOrderNote: 'Demo seller: WhatsApp will ask you who to send this to.',
    close: 'Close',
    more: 'More',
    fewer: 'Fewer',
    call: 'Call',
    callName: (name: string) => `Call ${name}`,
    directionsTo: (name: string) => `Directions to ${name}`,
    phoneLabel: 'Phone',
    websiteLabel: 'Website',
    instagramLabel: 'Instagram',
    mapsReviews: 'Reviews and photos on Google Maps',
    nearMoreeb: 'Closest to Tal Moreeb',
    deliversNearby: 'Nearby',
    unconfirmed: 'Not yet confirmed',
    publicNoteTitle: 'About these details',
    publicNoteBody: (date: string, site: boolean) =>
      `Hayyak gathered these details from the business's public Google Maps listing${site ? ' and website' : ''} on ${date}. The business hasn't confirmed them yet, so check hours and prices when you get in touch.`,
    photoOwner: 'Photo: the business',
    photoOwnerPending: 'Photo: from the business’s Google Maps page, waiting for its permission',
    photoLicensed: (credit: string) => `Photo: ${credit}. It shows what they offer, not the place itself.`,
    photoStock: 'Photo: illustrative stock photo (Open Images, CC BY 2.0)',
    publicWaNote: 'This number comes from the business\'s public listing. If WhatsApp can\'t open a chat, call instead.',
    callInstead: 'Call instead',
    openNow: 'Open now',
    closedNow: 'Closed',
    open24: 'Open 24 hours',
    closesAt: (time: string) => `Closes ${time}`,
    opensAt: (time: string) => `Opens ${time}`,
    opensTomorrow: (time: string) => `Opens tomorrow ${time}`,
    fromMoreebA11y: (km: string) => `${km} from Tal Moreeb`,
    showAll: (n: number) => `Show all ${n}`,
    showFewer: 'Show fewer',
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
    updateListing: 'هل هذا مشروعك؟ أكّده أو حدّثه أو اطلب حذفه',
    sample: 'إعلان تجريبي',
    localBadge: 'مشروع محلي',
    back: 'رجوع',
    searching: 'نبحث عن خيارات محلية…',
    aiNote: 'اختيار بالذكاء الاصطناعي من البائعين المحليين',
    waMessage: (name: string) => `السلام عليكم ${name}، وجدتكم في تطبيق حيّاك. أرغب في طلب / حجز: `,
    waUpdate: (name: string) => `السلام عليكم فريق حيّاك، أرغب في تحديث إعلاني: ${name}`,
    impact: 'الأثر حتى الآن',
    visitors: 'زوار',
    searches: 'عمليات بحث',
    taps: 'مرات تواصل فيها الزوار مع مشروع محلي',
    sellersReached: 'مشاريع محلية تم التواصل معها',
    error: 'حدث خطأ. حاول مرة أخرى.',
    home: 'الرئيسية',
    ask: 'اسأل',
    saved: 'المحفوظ',
    localFamilies: 'مشاريع محلية',
    sellersIn: (n: number) => `${n} ${n >= 3 && n <= 10 ? 'أماكن' : 'مكانًا'} في الظفرة`,
    heroTitle: 'تذوّق ليوا\nمن المزرعة إليك',
    order: 'اطلب',
    skip: 'تخطَّ',
    save: 'احفظ',
    share: 'شارك',
    upNext: 'التالي',
    allSeen: 'شاهدت الجميع',
    startOver: 'ابدأ من جديد',
    askTitle: 'اسأل حيّاك',
    askHint: 'قل لي ماذا تريد، وأين تقيم، وكم عددكم. أقترح أماكن حقيقية في الظفرة فقط.',
    askPlaceholder: 'اسأل عن أكل، تمور، مخيمات…',
    answersFrom: 'إجابات من',
    localSellersCount: (n: number) => `${n} ${n >= 3 && n <= 10 ? 'مشاريع محلية' : 'مشروعًا محليًا'}`,
    aiFound: (n: number) => (n === 1 ? 'وجدت مشروعًا محليًا واحدًا لطلبك.' : n === 2 ? 'وجدت مشروعين محليين لطلبك.' : `وجدت ${n} ${n <= 10 ? 'مشاريع محلية' : 'مشروعًا محليًا'} لطلبك.`),
    aiNone: 'ما وجدت مشروعًا محليًا مناسبًا. جرّب كلمات أخرى أو تصفح الأقسام.',
    localFirst: 'البائعون المحليون أولًا',
    openChatWith: (name: string) => `راسل ${name}`,
    savedTitle: 'المحفوظ',
    savedEmptyTitle: 'لا شيء محفوظ بعد',
    savedEmpty: 'اضغط على علامة الحفظ عند أي مكان ليظهر هنا. يُحفظ على هذا الجهاز فقط.',
    browseHome: 'اكتشف الأماكن',
    priceLabel: 'السعر',
    typeLabel: 'النوع',
    deliversLabel: 'التوصيل',
    camps: 'للمخيمات',
    pickup: 'استلام',
    ordersLabel: 'الطلب',
    whatsapp: 'واتساب',
    about: 'نبذة',
    details: 'التفاصيل',
    directions: 'الاتجاهات',
    seeAll: 'عرض الكل',
    categories: 'استكشف حسب النوع',
    askCta: 'محتار؟ اسأل بكلماتك.',
    impactNote: 'أرقام مباشرة من التطبيق. كل طلب يذهب مباشرة إلى المشروع عبر واتساب أو الهاتف، بدون عمولة.',
    demo: 'تجريبي',
    photoCredit: 'الصور: من المشاريع نفسها حين تسمح بذلك، وإلا فصور مرخّصة للاستخدام من Flickr وويكيميديا كومنز مع ذكر أصحابها.',
    shareText: (name: string) => `${name} على حيّاك`,
    stageTitle: 'اطلب مباشرة من عائلات الظفرة',
    stagePointAsk: 'اسأل بكلماتك، بالعربية أو الإنجليزية',
    stagePointLocal: 'المشاريع المحلية دائمًا في المقدمة',
    stagePointOrder: 'ضغطة واحدة تفتح واتساب أو اتصالًا مع المشروع، بدون عمولة',
    stageHint: 'صُمّم للهاتف. افتح هذه الصفحة على هاتفك.',
    stageDemoTitle: 'هذا عرض تجريبي على الويب',
    stageDemoHeading: 'عرض تجريبي على الويب',
    gateBody: 'حيّاك تطبيق أصلي للهاتف. هذه الصفحة عرض تجريبي مبسّط على الويب لتجربته بسرعة. لأفضل تجربة ننصحك باستخدام تطبيق الهاتف.',
    gateButton: 'فهمت',
    stageDemoBody: 'حيّاك تطبيق للهاتف. للتجربة الحقيقية افتح هذه الصفحة على هاتفك أو شغّل التطبيق من الكود.',
    savedToast: 'تم الحفظ',
    removedToast: 'أُزيل من المحفوظ',
    undo: 'تراجع',
    linkCopied: 'تم نسخ الرابط',
    retry: 'حاول مجددًا',
    offline: 'نعرض آخر قائمة محفوظة. يبدو أنك غير متصل.',
    loadError: 'تعذّر تحميل البائعين.',
    notFound: 'هذا المكان لم يعد مدرجًا.',
    backHome: 'العودة للرئيسية',
    emptyCategory: 'لا توجد مشاريع محلية هنا بعد.',
    emptyCategoryHint: 'تعرف أحدًا؟ أخبرنا لنضيفه.',
    suggest: 'اقترح مشروعًا',
    waSuggest: (category: string) => `السلام عليكم فريق حيّاك، أقترح مشروعًا محليًا في قسم ${category}: `,
    savedCount: (n: number) => (n === 1 ? 'مكان واحد محفوظ لوقت لاحق' : n === 2 ? 'مكانان محفوظان لوقت لاحق' : `${n} ${n <= 10 ? 'أماكن محفوظة' : 'مكانًا محفوظًا'} لوقت لاحق`),
    newChat: 'محادثة جديدة',
    thinking: ['نقرأ قائمة الأماكن المحلية…', 'نطابق طلبك…', 'نتحقق ممن يوصّل…'],
    live: 'مباشر',
    localShare: (pct: number) => `${pct}٪ من التواصل ذهب إلى مشاريع محلية`,
    localShareNote: 'المشاريع المحلية تظهر دائمًا أولًا، والسلاسل والفنادق تظهر تحتها فقط.',
    howWeCount: 'كيف نحسب',
    howWeCountBody: 'الزائر هو جلسة واحدة في التطبيق. يُحسب التواصل كل مرة يفتح فيها أحدهم واتساب أو يتصل بمشروع من حيّاك. لا نحفظ أسماء ولا أرقام هواتف.',
    fromMoreeb: 'تل مرعب',
    km: (n: number) => `${n} كم`,
    orderFromName: (name: string) => `اطلب من ${name}`,
    moreFamilies: 'مشاريع محلية أخرى',
    all: 'الكل',
    orderTitle: 'طلبك',
    orderFrom: (name: string) => `من ${name}`,
    whatLabel: 'ماذا تريد؟',
    peopleLabel: 'لكم شخص؟',
    whenLabel: 'متى؟',
    today: 'اليوم',
    tomorrow: 'غدًا',
    anotherDay: 'يوم آخر',
    whereLabel: 'كيف تريد استلامه؟',
    pickUpOpt: 'أستلمه بنفسي',
    deliverOpt: 'توصيل لي',
    noteLabel: 'ملاحظات أخرى؟',
    notePlaceholder: 'حساسية، اسم المخيم، علامة مميزة…',
    previewLabel: 'رسالتك',
    sendOnWhatsApp: 'أرسل عبر واتساب',
    orderSent: 'فُتح واتساب. أرسل الرسالة لإتمام طلبك.',
    demoOrderNote: 'بائع تجريبي: سيسألك واتساب لمن تريد إرسال الرسالة.',
    close: 'إغلاق',
    more: 'أكثر',
    fewer: 'أقل',
    call: 'اتصل',
    callName: (name: string) => `اتصل بـ${name}`,
    directionsTo: (name: string) => `الاتجاهات إلى ${name}`,
    phoneLabel: 'الهاتف',
    websiteLabel: 'الموقع الإلكتروني',
    instagramLabel: 'إنستغرام',
    mapsReviews: 'التقييمات والصور على خرائط Google',
    nearMoreeb: 'الأقرب إلى تل مرعب',
    deliversNearby: 'للمنطقة',
    unconfirmed: 'لم يؤكَّد بعد',
    publicNoteTitle: 'عن هذه البيانات',
    publicNoteBody: (date: string, site: boolean) =>
      `جمع حيّاك هذه البيانات من صفحة النشاط العامة على خرائط Google${site ? ' وموقعه الإلكتروني' : ''} في ${date}. لم يؤكدها النشاط بعد، فتحقق من الأوقات والأسعار عند التواصل معه.`,
    photoOwner: 'الصورة: من المشروع نفسه',
    photoOwnerPending: 'الصورة: من صفحة المشروع على خرائط Google، بانتظار إذنه',
    photoLicensed: (credit: string) => `الصورة: ${credit}. توضح ما يقدمه المكان وليست للمكان نفسه.`,
    photoStock: 'الصورة: صورة توضيحية (Open Images، CC BY 2.0)',
    publicWaNote: 'هذا الرقم من الصفحة العامة للنشاط. إذا لم يفتح واتساب محادثة، اتصل بدلًا من ذلك.',
    callInstead: 'اتصل بدلًا من ذلك',
    openNow: 'مفتوح الآن',
    closedNow: 'مغلق',
    open24: 'مفتوح 24 ساعة',
    closesAt: (time: string) => `يغلق ${time}`,
    opensAt: (time: string) => `يفتح ${time}`,
    opensTomorrow: (time: string) => `يفتح غدًا ${time}`,
    fromMoreebA11y: (km: string) => `${km} من تل مرعب`,
    showAll: (n: number) => `عرض الكل (${n})`,
    showFewer: 'عرض أقل',
  },
} as const;

export type Strings = (typeof STRINGS)['en'];

type Ctx = { lang: Lang; t: Strings; isRTL: boolean; setLang: (l: Lang) => void; pick: <T>(en: T, ar: T | undefined) => T };
const I18nContext = createContext<Ctx | null>(null);

const LANG_KEY = 'hayyak.lang';
const isLang = (v: unknown): v is Lang => v === 'ar' || v === 'en';

function initialLang(): Lang {
  if (Platform.OS === 'web') {
    if (typeof window === 'undefined') return 'en';
    // ?lang=ar or ?lang=en in a shared link wins over the saved choice.
    const fromUrl = new URLSearchParams(window.location.search).get('lang');
    try {
      if (isLang(fromUrl)) {
        // Remember it, so the rest of the visit stays in the language of the link.
        window.localStorage.setItem(LANG_KEY, fromUrl);
        return fromUrl;
      }
      const saved = window.localStorage.getItem(LANG_KEY);
      if (isLang(saved)) return saved;
    } catch {
      // Private browsing can block storage: the link still wins, then the browser language.
      if (isLang(fromUrl)) return fromUrl;
    }
    return navigator.language?.startsWith('ar') ? 'ar' : 'en';
  }
  // Phones start in the device language until the saved choice has been read.
  try {
    return Intl.DateTimeFormat().resolvedOptions().locale.startsWith('ar') ? 'ar' : 'en';
  } catch {
    return 'en';
  }
}

/** The language lives outside React so the server, the first client frame and later frames can each read the right value. */
let current: Lang | undefined;
let restored = false;
const subs = new Set<() => void>();
const getLang = () => (current ??= initialLang());
const getServerLang = (): Lang => 'en';

function setLang(next: Lang) {
  if (next === getLang()) return;
  current = next;
  subs.forEach((f) => f());
  if (Platform.OS === 'web') {
    try {
      window.localStorage.setItem(LANG_KEY, next);
    } catch {
      // Storage blocked: the choice still holds for this visit.
    }
  } else {
    AsyncStorage.setItem(LANG_KEY, next).catch(() => {});
  }
}

function subscribe(f: () => void) {
  subs.add(f);
  if (!restored && Platform.OS !== 'web') {
    restored = true;
    AsyncStorage.getItem(LANG_KEY)
      .then((saved) => {
        if (isLang(saved) && saved !== current) {
          current = saved;
          subs.forEach((s) => s());
        }
      })
      .catch(() => {});
  }
  return () => {
    subs.delete(f);
  };
}

export function I18nProvider({ children }: { children: ReactNode }) {
  // The server always renders English; the browser then switches to the visitor's language without a hydration mismatch.
  const lang = useSyncExternalStore(subscribe, getLang, getServerLang);
  useEffect(() => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      document.documentElement.lang = lang;
      document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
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

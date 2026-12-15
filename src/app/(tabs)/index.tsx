import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import type { GenerateMetadataFunction } from 'expo-router/server';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { Deck, DeckSkeleton } from '@/components/deck';
import { Icon, Orb } from '@/components/icons';
import { ListingRow, ListingRowSkeleton } from '@/components/listing-card';
import { Appear, Press, Skeleton } from '@/components/motion';
import { Button, CircleButton, Gradient, LangToggle, Logo, Screen, SectionTitle, T } from '@/components/ui';
import { G } from '@/constants/theme';
import { CATEGORIES } from '@/data/categories';
import { CATEGORY_PHOTO } from '@/data/photos';
import type { Listing } from '@/data/types';
import { useI18n } from '@/lib/i18n';
import { kmFromMoreeb } from '@/lib/listing';
import { useListings } from '@/lib/listings';
import { ListingImage } from '@/components/listing-image';

export const generateMetadata: GenerateMetadataFunction = () => ({
  title: 'Hayyak · Order straight from the families of Al Dhafra',
  description: 'Restaurants, cafés, date shops, camp services and desert stays in Liwa and Al Dhafra, with hours, prices and one-tap WhatsApp or call. Local businesses first, no commission.',
});

const EXAMPLES = {
  en: ['Dates to take home as a gift', 'Emirati breakfast with harees', 'Rent a caravan at Tal Moreeb', 'Coffee open late in Mezaira\'a', 'Mandi for 10 people', 'Tyre repair before the dunes'],
  ar: ['تمور آخذها معي هدية', 'فطور إماراتي مع هريس', 'تأجير كرفان في تل مرعب', 'قهوة تفتح متأخرًا في مزيرعة', 'مندي لعشرة أشخاص', 'تصليح إطارات قبل الطلعة'],
} as const;

/** The swipe deck shows the first few local listings; the list below has them all. */
const DECK_SIZE = 12;
/** How many of the nearest places the home list shows before "Show all". */
const LIST_SIZE = 15;

export default function Home() {
  const { t, pick, isRTL } = useI18n();
  const { all, locals, status, stale, refresh } = useListings();
  const [showAll, setShowAll] = useState(false);
  const loading = all === null && status !== 'error';
  // Festival visitors camp at Tal Moreeb, so the full list runs from nearest to farthest.
  const nearest = locals.map((l) => ({ l, km: kmFromMoreeb(l) })).sort((a, b) => (a.km ?? 9999) - (b.km ?? 9999));

  return (
    <Screen gap={18} onRefresh={refresh}>
      <View style={styles.header}>
        <LangToggle />
        <Logo size={32} />
        <CircleButton icon="search" label={t.askTitle} onPress={() => router.navigate('/ask')} />
      </View>

      <FamiliesStrip listings={locals} loading={loading} />

      {loading ? (
        <DeckSkeleton />
      ) : locals.length > 0 ? (
        <Appear kind="fade"><Deck listings={locals.slice(0, DECK_SIZE)} /></Appear>
      ) : (
        <Appear style={styles.notice}>
          <View style={styles.noticeIcon}><Icon name="warning-circle" size={28} color={G.ink} /></View>
          <T w={600} size={17} style={styles.center}>{t.loadError}</T>
          <Button label={t.retry} variant="dark" onPress={() => refresh()} style={{ alignSelf: 'stretch' }} />
        </Appear>
      )}

      {stale ? (
        <Appear kind="riseSmall" style={styles.offline}>
          <Icon name="wifi-slash" size={16} color={G.muted} />
          <T size={13} color={G.muted} style={{ flex: 1 }}>{t.offline}</T>
        </Appear>
      ) : null}

      <SectionTitle>{t.categories}</SectionTitle>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        decelerationRate="fast"
        snapToInterval={150}
        style={{ marginHorizontal: -16, direction: isRTL ? 'rtl' : 'ltr' }}
        contentContainerStyle={styles.rail}>
        {CATEGORIES.map((c) => {
          const count = locals.filter((l) => l.category === c.id).length;
          return (
            <Press
              key={c.id}
              accessibilityRole="link"
              accessibilityLabel={pick(c.en, c.ar)}
              onPress={() => router.push({ pathname: '/category/[id]', params: { id: c.id } })}
              scale={0.95}
              hover={1.03}
              style={styles.catTile}>
              <Image source={CATEGORY_PHOTO[c.id]} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} />
              <LinearGradient colors={['rgba(23,20,15,0)', 'rgba(23,20,15,0.75)']} style={StyleSheet.absoluteFill} />
              {count > 0 ? (
                <View style={styles.catCount}><T w={700} size={12}>{count}</T></View>
              ) : null}
              <T w={700} size={16} color={G.cream} style={styles.catLabel}>{pick(c.en, c.ar)}</T>
            </Press>
          );
        })}
      </ScrollView>

      <AskTeaser />

      <SectionTitle>{t.nearMoreeb}</SectionTitle>
      <View style={{ gap: 10 }}>
        {loading
          ? [0, 1, 2].map((i) => <ListingRowSkeleton key={i} />)
          : (showAll ? nearest : nearest.slice(0, LIST_SIZE)).map(({ l, km }, i) => <Appear key={l.id} i={i % LIST_SIZE}><ListingRow listing={l} km={km} /></Appear>)}
      </View>
      {!loading && nearest.length > LIST_SIZE ? (
        <Button
          label={showAll ? t.showFewer : t.showAll(nearest.length)}
          variant="light"
          onPress={() => setShowAll((v) => !v)}
          icon={<Icon name="caret-down" size={18} color={G.ink} />}
        />
      ) : null}
      <T size={11} color={G.soft} style={styles.center}>{t.photoCredit}</T>
    </Screen>
  );
}

/** Overlapping photos + "Local businesses · N places". */
function FamiliesStrip({ listings, loading }: { listings: Listing[]; loading: boolean }) {
  const { t } = useI18n();
  if (loading) {
    return (
      <View style={styles.strip}>
        <View style={{ flexDirection: 'row' }}>
          {[0, 1, 2].map((i) => <Skeleton key={i} radius={22} style={[styles.avatar, i > 0 && { marginStart: -14 }]} />)}
        </View>
        <View style={{ alignItems: 'flex-end', gap: 7 }}>
          <Skeleton style={{ width: 120, height: 15 }} radius={7} />
          <Skeleton style={{ width: 150, height: 11 }} radius={6} />
        </View>
      </View>
    );
  }
  return (
    <View style={styles.strip}>
      <View style={{ flexDirection: 'row' }}>
        {listings.slice(0, 3).map((l, i) => (
          <Appear key={l.id} kind="pop" i={i}>
            <ListingImage listing={l} style={[styles.avatar, i > 0 && { marginStart: -14 }]} contentFit="cover" />
          </Appear>
        ))}
        {listings.length > 3 ? (
          <Appear kind="pop" i={3}>
            <View style={[styles.avatar, styles.avatarMore]}><T w={600} size={13}>+{listings.length - 3}</T></View>
          </Appear>
        ) : null}
      </View>
      <Appear kind="fade" style={{ alignItems: 'flex-end', flexShrink: 1 }}>
        <T w={600} size={17}>{t.localFamilies}</T>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <Icon name="users" size={14} color={G.muted} />
          <T size={13} color={G.muted}>{t.sellersIn(listings.length)}</T>
        </View>
      </Appear>
    </View>
  );
}

/** Types out one line, holds it, then moves to the next. */
function useTypewriter(lines: readonly string[]) {
  const reduced = useReducedMotion();
  const [at, setAt] = useState({ line: 0, chars: 0, hold: 0 });
  useEffect(() => {
    if (reduced) return;
    const id = setInterval(
      () =>
        setAt((s) => {
          const full = lines[s.line % lines.length].length;
          if (s.chars < full) return { ...s, chars: s.chars + 1 };
          if (s.hold < 30) return { ...s, hold: s.hold + 1 };
          return { line: s.line + 1, chars: 0, hold: 0 };
        }),
      52,
    );
    return () => clearInterval(id);
  }, [lines, reduced]);
  const line = lines[at.line % lines.length];
  return reduced ? line : line.slice(0, at.chars);
}

/** Dark card that shows what you can ask by typing the examples out. Opens the Ask tab. */
function AskTeaser() {
  const { t, lang, isRTL } = useI18n();
  const typed = useTypewriter(EXAMPLES[lang]);
  return (
    <Press accessibilityRole="link" accessibilityLabel={t.askCta} onPress={() => router.navigate('/ask')} scale={0.975} hover={1.01} style={styles.askCard}>
      <View style={styles.askHead}>
        <Orb size={40} />
        <T w={600} size={17} color={G.cream} style={{ flex: 1 }}>{t.askCta}</T>
      </View>
      <View style={styles.askInput}>
        <T size={15} color={G.cream} numberOfLines={1} style={{ flex: 1 }}>
          {typed}
          <T size={15} color={G.grad[1]}>|</T>
        </T>
        <Gradient style={styles.askSend}><Icon name="send" size={18} color={G.ink} flip={isRTL} /></Gradient>
      </View>
    </Press>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 8 },
  center: { textAlign: 'center' },
  strip: { height: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  avatar: { width: 44, height: 44, borderRadius: 22, borderWidth: 3, borderColor: G.bg, backgroundColor: G.line },
  avatarMore: { marginStart: -14, backgroundColor: G.card, alignItems: 'center', justifyContent: 'center' },
  notice: { backgroundColor: G.card, borderRadius: 32, padding: 24, gap: 16, alignItems: 'center' },
  noticeIcon: { width: 60, height: 60, borderRadius: 30, backgroundColor: G.bg, alignItems: 'center', justifyContent: 'center' },
  offline: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: G.card, borderRadius: 18, paddingVertical: 10, paddingHorizontal: 14 },
  rail: { gap: 10, paddingHorizontal: 16 },
  catTile: { width: 140, height: 170, borderRadius: 26, overflow: 'hidden', backgroundColor: G.line, justifyContent: 'flex-end' },
  catCount: { position: 'absolute', top: 10, end: 10, minWidth: 26, height: 26, borderRadius: 13, paddingHorizontal: 8, backgroundColor: 'rgba(255,255,255,0.92)', alignItems: 'center', justifyContent: 'center' },
  catLabel: { padding: 14 },
  askCard: { backgroundColor: G.ink, borderRadius: 32, padding: 18, gap: 16 },
  askHead: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  askInput: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: G.ink2, borderRadius: 999, paddingStart: 18, padding: 6 },
  askSend: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
});

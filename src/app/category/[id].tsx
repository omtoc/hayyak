import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams } from 'expo-router';
import type { GenerateMetadataFunction } from 'expo-router/server';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { Extrapolation, interpolate, useAnimatedRef, useAnimatedStyle, useScrollOffset } from 'react-native-reanimated';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/icons';
import { ListingRow, ListingRowSkeleton } from '@/components/listing-card';
import { Appear } from '@/components/motion';
import { Button, Chip, CircleButton, LangToggle, T, goBack } from '@/components/ui';
import { G, MaxContentWidth } from '@/constants/theme';
import { CATEGORIES } from '@/data/categories';
import { CATEGORY_PHOTO } from '@/data/photos';
import { REGIONS, regionOf, type RegionId } from '@/data/regions';
import { TEAM_WHATSAPP, openWhatsApp } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { kmFromMoreeb } from '@/lib/listing';
import { useListings } from '@/lib/listings';

export const generateMetadata: GenerateMetadataFunction = (_request, params) => {
  const cat = CATEGORIES.find((c) => c.id === params.id);
  return {
    title: `${cat?.en ?? 'Browse'} in Al Dhafra · Hayyak`,
    description: 'Local businesses in Liwa and Al Dhafra, with hours, prices and one-tap WhatsApp or call.',
  };
};

const HERO = 300;

export default function Category() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, pick, isRTL } = useI18n();
  const insets = useSafeAreaInsets();
  const { all, status } = useListings();
  const [campsOnly, setCampsOnly] = useState(false);
  const [region, setRegion] = useState<RegionId | 'all'>('all');
  const scroll = useAnimatedRef<Animated.ScrollView>();
  const y = useScrollOffset(scroll);

  const cat = CATEGORIES.find((c) => c.id === id);
  const inCat = all?.filter((l) => l.category === id) ?? [];
  // Areas that have something in this category; the chips only appear when there is a choice to make.
  const regions = REGIONS.filter((r) => inCat.some((l) => regionOf(l) === r.id));
  const inRegion = region === 'all' ? inCat : inCat.filter((l) => regionOf(l) === region);
  const locals = inCat.filter((l) => l.kind === 'local');
  const localsHere = inRegion.filter((l) => l.kind === 'local');
  const shown = campsOnly ? localsHere.filter((l) => l.delivers_to_camps) : localsHere;
  const nearby = campsOnly ? [] : inRegion.filter((l) => l.kind === 'mainstream');
  const loading = all === null && status !== 'error';
  const canFilter = locals.some((l) => l.delivers_to_camps) && locals.some((l) => !l.delivers_to_camps);
  const name = cat ? pick(cat.en, cat.ar) : '';

  const photoStyle = useAnimatedStyle(() => {
    const v = y.get();
    return { transform: [{ translateY: v > 0 ? v * 0.45 : v * 0.5 }, { scale: v < 0 ? 1 - v / HERO : 1 }] };
  });
  const titleStyle = useAnimatedStyle(() => ({ opacity: interpolate(y.get(), [0, HERO * 0.6], [1, 0], Extrapolation.CLAMP) }));

  return (
    <SafeAreaView edges={['left', 'right']} style={styles.fill}>
      <Animated.ScrollView ref={scroll} scrollEventThrottle={16} contentContainerStyle={{ paddingBottom: 40 + insets.bottom }} showsVerticalScrollIndicator={false}>
        <View style={[styles.column, { direction: isRTL ? 'rtl' : 'ltr' }]}>
          <View style={[styles.hero, { height: HERO + insets.top }]}>
            {cat ? (
              <Animated.View style={[StyleSheet.absoluteFill, photoStyle]}>
                <Image source={CATEGORY_PHOTO[cat.id]} style={StyleSheet.absoluteFill} contentFit="cover" priority="high" />
              </Animated.View>
            ) : null}
            <LinearGradient colors={['rgba(23,20,15,0.4)', 'rgba(23,20,15,0.08)', 'rgba(23,20,15,0.78)']} style={StyleSheet.absoluteFill} />
            <Animated.View style={[styles.heroText, titleStyle]}>
              <T size={14} color="rgba(243,238,231,0.88)">{loading ? ' ' : t.localSellersCount(locals.length)}</T>
              <T w={700} color="#FFFFFF" style={[styles.title, isRTL && styles.titleAr]}>{name}</T>
            </Animated.View>
          </View>

          <View style={styles.list}>
            {regions.length > 1 ? (
              <Appear kind="riseSmall">
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16, direction: isRTL ? 'rtl' : 'ltr' }} contentContainerStyle={styles.filters}>
                  <Chip label={t.all} active={region === 'all'} onPress={() => setRegion('all')} />
                  {regions.map((r) => <Chip key={r.id} label={pick(r.en, r.ar)} active={region === r.id} onPress={() => setRegion(r.id)} />)}
                </ScrollView>
              </Appear>
            ) : null}
            {canFilter ? (
              <Appear kind="riseSmall" style={[styles.filters, { paddingHorizontal: 0 }]}>
                <Chip label={t.all} active={!campsOnly} onPress={() => setCampsOnly(false)} />
                <Chip label={t.deliversToCamps} active={campsOnly} onPress={() => setCampsOnly(true)} icon={<Icon name="tent" size={15} color={campsOnly ? G.cream : G.ink} />} />
              </Appear>
            ) : null}

            {loading ? [0, 1, 2].map((i) => <ListingRowSkeleton key={i} />) : null}

            {shown.map((l, i) => <Appear key={`${region}-${l.id}`} i={i}><ListingRow listing={l} km={kmFromMoreeb(l)} /></Appear>)}

            {!loading && locals.length === 0 ? (
              <Appear style={styles.empty}>
                <View style={styles.emptyIcon}><Icon name="storefront" size={28} color={G.ink} /></View>
                <T w={600} size={17} style={styles.center}>{t.emptyCategory}</T>
                <T size={15} color={G.muted} style={styles.center}>{t.emptyCategoryHint}</T>
                <Button label={t.suggest} variant="dark" onPress={() => openWhatsApp(TEAM_WHATSAPP, t.waSuggest(name))} style={{ alignSelf: 'stretch', marginTop: 4 }} />
              </Appear>
            ) : null}

            {nearby.length > 0 ? <T w={600} size={14} color={G.muted} style={{ marginTop: 10 }}>{t.alsoNearby}</T> : null}
            {nearby.map((l, i) => <Appear key={`${region}-${l.id}`} i={shown.length + i}><ListingRow listing={l} km={kmFromMoreeb(l)} muted /></Appear>)}
          </View>
        </View>
      </Animated.ScrollView>

      <View pointerEvents="box-none" style={[styles.top, { paddingTop: insets.top + 14, direction: isRTL ? 'rtl' : 'ltr' }]}>
        <CircleButton icon="arrow-left" flip={isRTL} label={t.back} variant="glass" size={50} onPress={goBack} />
        <LangToggle />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: G.bg },
  column: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  hero: { borderBottomLeftRadius: 36, borderBottomRightRadius: 36, overflow: 'hidden', backgroundColor: G.ink2 },
  heroText: { position: 'absolute', left: 16, right: 16, bottom: 22, gap: 4 },
  title: { fontSize: 44, lineHeight: 46, letterSpacing: -1.6 },
  titleAr: { lineHeight: 60, letterSpacing: 0 },
  top: { position: 'absolute', top: 0, left: 0, right: 0, width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center', flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 16 },
  list: { padding: 16, gap: 10 },
  filters: { flexDirection: 'row', gap: 8, marginBottom: 4, paddingHorizontal: 16 },
  center: { textAlign: 'center' },
  empty: { backgroundColor: G.card, borderRadius: 32, padding: 24, gap: 10, alignItems: 'center' },
  emptyIcon: { width: 60, height: 60, borderRadius: 30, backgroundColor: G.bg, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
});

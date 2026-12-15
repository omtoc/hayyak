import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import type { GenerateMetadataFunction } from 'expo-router/server';
import { useEffect, type ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { Extrapolation, interpolate, useAnimatedRef, useAnimatedStyle, useScrollOffset, type SharedValue } from 'react-native-reanimated';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, WhatsAppGlyph, type IconName } from '@/components/icons';
import { PhotoTile, SaveMark, useSaveToggle } from '@/components/listing-card';
import { Appear, Press, Skeleton } from '@/components/motion';
import { Button, Chip, CircleButton, Glass, Gradient, LocalTag, Screen, SectionTitle, T, TopBar, goBack } from '@/components/ui';
import { G, MaxContentWidth } from '@/constants/theme';
import { typeLabel } from '@/data/kinds';
import type { PhotoKind } from '@/data/photos';
import type { Listing } from '@/data/types';
import { TEAM_WHATSAPP, openWhatsApp, track } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { callListing, formatDay, formatPhone, hasMap as hasLocation, openDirections, openLink, prettyUrl, primaryContact } from '@/lib/contact';
import { cleanName, kmFromMoreeb, shareListing } from '@/lib/listing';
import { useListing, useListings } from '@/lib/listings';
import { useListingPhoto } from '@/hooks/use-listing-photo';
import { CSS_OUT, D, KF } from '@/lib/motion';
import { openOrder } from '@/lib/order';

export const generateMetadata: GenerateMetadataFunction = () => ({
  title: 'Local business · Hayyak',
  description: 'A local business in Al Dhafra. See what it offers, its hours and how to reach it.',
});

const HERO = 470;

export default function ListingScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useI18n();
  const { listing, missing } = useListing(id);

  useEffect(() => {
    track('listing_view', { listing_id: id });
  }, [id]);

  if (missing) {
    return (
      <Screen nav={false}>
        <TopBar back />
        <Appear style={styles.notice}>
          <View style={styles.noticeIcon}><Icon name="storefront" size={28} color={G.ink} /></View>
          <T w={600} size={17} style={{ textAlign: 'center' }}>{t.notFound}</T>
          <Button label={t.backHome} variant="dark" onPress={() => router.replace('/')} style={{ alignSelf: 'stretch' }} />
        </Appear>
      </Screen>
    );
  }
  if (!listing) return <ListingSkeleton />;
  // Keyed so every seller starts at the top with fresh entrances.
  return <ListingView key={listing.id} listing={listing} />;
}

function ListingView({ listing }: { listing: Listing }) {
  const { t, pick, lang, isRTL } = useI18n();
  const insets = useSafeAreaInsets();
  const { locals } = useListings();
  const scroll = useAnimatedRef<Animated.ScrollView>();
  const y = useScrollOffset(scroll);
  const photo = useListingPhoto(listing);

  const name = cleanName(pick(listing.name_en, listing.name_ar));
  const kind = typeLabel(listing);
  const price = pick(listing.price_note_en, listing.price_note_ar);
  const hours = pick(listing.hours_en, listing.hours_ar);
  const km = kmFromMoreeb(listing);
  const hasMap = hasLocation(listing);
  const openMap = () => openDirections(listing);
  const contact = primaryContact(listing);
  const others = locals.filter((l) => l.id !== listing.id).slice(0, 8);

  // Three short facts as tiles; anything long (prices, hours) reads better as a full-width row below.
  const tiles: { icon: IconName | 'wa'; label: string; value: string }[] = [
    { icon: 'storefront', label: t.typeLabel, value: pick(kind.en, kind.ar) },
    listing.delivers_to_camps
      ? { icon: 'truck', label: t.deliversLabel, value: t.camps }
      : listing.delivery_areas_en
        ? { icon: 'truck', label: t.deliversLabel, value: t.deliversNearby }
        : { icon: 'pin', label: t.deliversLabel, value: t.pickup },
    km != null ? { icon: 'path', label: t.fromMoreeb, value: t.km(km) } : { icon: 'wa', label: t.ordersLabel, value: t.whatsapp },
  ];
  const details: [IconName, string, string | undefined][] = [
    ['tag', t.price, price],
    ['pin', t.area, pick(listing.area_en, listing.area_ar)],
    ['clock', t.hours, hours],
    ['truck', t.deliveryAreas, pick(listing.delivery_areas_en, listing.delivery_areas_ar)],
  ];
  // Ways to reach the business or read more about it, each a tappable row.
  const links: { icon: IconName; label: string; value?: string; dark?: boolean; onPress: () => void }[] = [];
  if (listing.phone) links.push({ icon: 'phone', label: t.phoneLabel, value: formatPhone(listing.phone), onPress: () => callListing(listing, lang) });
  if (listing.website) links.push({ icon: 'globe', label: t.websiteLabel, value: prettyUrl(listing.website), onPress: () => openLink(listing.website!) });
  if (listing.instagram) links.push({ icon: 'instagram', label: t.instagramLabel, value: `\u2066@${listing.instagram}\u2069`, onPress: () => openLink(`https://www.instagram.com/${listing.instagram}`) });
  if (listing.maps_url) links.push({ icon: 'map-trifold', label: t.mapsReviews, onPress: () => openLink(listing.maps_url!) });
  if (hasMap) links.push({ icon: 'directions', label: t.directions, dark: true, onPress: openMap });

  // The bar's round buttons; the wide one is the best way to reach this business.
  const circles: ReactNode[] = [];
  if (hasMap && contact !== 'map') circles.push(<CircleButton key="map" icon="directions" label={t.directions} variant="dark" size={56} flip={isRTL} onPress={openMap} />);
  if (listing.phone && contact !== 'call') circles.push(<CircleButton key="call" icon="phone" label={t.call} variant="dark" size={56} onPress={() => callListing(listing, lang)} />);
  circles.push(<CircleButton key="share" icon="share" label={t.share} variant="dark" size={56} onPress={() => shareListing(listing, t.shareText(name), t.linkCopied)} />);
  const primary =
    contact === 'whatsapp'
      ? { label: circles.length >= 3 ? t.order : t.orderOnWhatsApp, a11y: t.orderOnWhatsApp, glyph: <WhatsAppGlyph size={22} color={G.ink} />, onPress: () => openOrder(listing) }
      : contact === 'call'
        ? { label: t.call, a11y: t.callName(name), glyph: <Icon name="phone" size={22} color={G.ink} />, onPress: () => callListing(listing, lang) }
        : contact === 'map'
          ? { label: t.directions, a11y: t.directionsTo(name), glyph: <Icon name="directions" size={22} color={G.ink} flip={isRTL} />, onPress: openMap }
          : null;

  // The photo moves at half the scroll speed, and stretches instead of showing a gap when pulled down.
  const photoStyle = useAnimatedStyle(() => {
    const v = y.get();
    return { transform: [{ translateY: v > 0 ? v * 0.45 : v * 0.5 }, { scale: v < 0 ? 1 - v / HERO : 1 }] };
  });
  const heroTextStyle = useAnimatedStyle(() => ({
    opacity: interpolate(y.get(), [0, HERO * 0.55], [1, 0], Extrapolation.CLAMP),
    transform: [{ translateY: interpolate(y.get(), [0, HERO], [0, -40], Extrapolation.CLAMP) }],
  }));

  return (
    <SafeAreaView edges={['left', 'right']} style={styles.fill}>
      <Animated.ScrollView ref={scroll} scrollEventThrottle={16} contentContainerStyle={{ paddingBottom: 130 + insets.bottom }} showsVerticalScrollIndicator={false}>
        <View style={[styles.column, { direction: isRTL ? 'rtl' : 'ltr' }]}>
          <View style={[styles.hero, { height: HERO + insets.top }]}>
            <Animated.View style={[StyleSheet.absoluteFill, photoStyle]}>
              <Image source={photo.source} onError={photo.onError} style={StyleSheet.absoluteFill} contentFit="cover" priority="high" />
            </Animated.View>
            <LinearGradient colors={['rgba(23,20,15,0.38)', 'rgba(23,20,15,0)', 'rgba(23,20,15,0)', 'rgba(23,20,15,0.78)']} locations={[0, 0.25, 0.5, 1]} style={StyleSheet.absoluteFill} />
            <Animated.View style={[styles.heroBottom, heroTextStyle]}>
              <Appear kind="riseSmall" style={styles.tagRow}>
                {listing.kind === 'local' ? <LocalTag label={t.localBadge} /> : null}
                <Glass style={styles.areaChip}>
                  <Icon name="pin" size={14} color={G.cream} />
                  <T w={500} size={12} color={G.cream} style={{ marginStart: 5 }}>{pick(listing.area_en, listing.area_ar)}</T>
                </Glass>
                {listing.sample ? <Glass style={styles.areaChip}><T w={500} size={12} color={G.cream}>{t.sample}</T></Glass> : null}
                {listing.verified === false && !listing.sample ? <Glass style={styles.areaChip}><T w={500} size={12} color={G.cream}>{t.unconfirmed}</T></Glass> : null}
              </Appear>
              <Appear delay={60}>
                <T w={700} color="#FFFFFF" style={[styles.title, isRTL && styles.titleAr]}>{name}</T>
              </Appear>
            </Animated.View>
          </View>

          <View style={styles.body}>
            <Appear delay={90} style={styles.tiles}>
              {tiles.map((tile) => (
                <View key={tile.label} style={styles.tile}>
                  {tile.icon === 'wa' ? <WhatsAppGlyph size={22} color={G.muted} /> : <Icon name={tile.icon} size={22} color={G.muted} />}
                  <View style={{ marginTop: 'auto', gap: 2 }}>
                    <T size={12} color={G.muted} numberOfLines={1}>{tile.label}</T>
                    <T w={700} size={tileSize(tile.value)} numberOfLines={2} style={styles.tileValue}>{tile.value}</T>
                  </View>
                </View>
              ))}
            </Appear>

            <Appear delay={150} style={{ gap: 12 }}>
              <T w={600} size={12} color={G.muted} style={styles.eyebrow}>{t.offers}</T>
              <View style={styles.offerRow}>
                {pick(listing.offers_en, listing.offers_ar).map((o) => <Chip key={o} label={o} />)}
              </View>
            </Appear>

            <Appear delay={200} style={{ gap: 8 }}>
              <T size={16} style={{ lineHeight: isRTL ? 28 : 24 }}>{pick(listing.description_en, listing.description_ar)}</T>
              <PhotoCredit listing={listing} kind={photo.kind} />
            </Appear>

            <Appear delay={250} style={styles.detailCard}>
              {details.filter(([, , v]) => v).map(([icon, k, v], i) => (
                <View key={k} style={[styles.detailRow, i > 0 && styles.detailDivider]}>
                  <View style={styles.detailIcon}><Icon name={icon} size={18} color={G.ink} /></View>
                  <View style={{ flex: 1 }}>
                    <T size={12} color={G.muted}>{k}</T>
                    <T w={500} size={15}>{v}</T>
                  </View>
                </View>
              ))}
              {links.map((l) => (
                <Press key={l.label} accessibilityRole="link" accessibilityLabel={l.value ? `${l.label}, ${l.value}` : l.label} onPress={l.onPress} scale={0.98} style={[styles.detailRow, styles.detailDivider]}>
                  <View style={[styles.detailIcon, l.dark && { backgroundColor: G.ink }]}>
                    <Icon name={l.icon} size={18} color={l.dark ? G.cream : G.ink} flip={l.icon === 'directions' && isRTL} />
                  </View>
                  {l.value ? (
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <T size={12} color={G.muted}>{l.label}</T>
                      <T w={600} size={15} numberOfLines={1}>{l.value}</T>
                    </View>
                  ) : (
                    <T w={600} size={15} style={{ flex: 1 }}>{l.label}</T>
                  )}
                  <Icon name="arrow-up-right" size={18} color={G.muted} flip={isRTL} />
                </Press>
              ))}
            </Appear>

            {listing.verified === false && !listing.sample ? (
              <Appear delay={280} style={styles.note}>
                <View style={styles.noteIcon}><Icon name="info" size={18} color={G.ink} /></View>
                <View style={{ flex: 1, gap: 4 }}>
                  <T w={600} size={15}>{t.publicNoteTitle}</T>
                  <T size={13} color={G.muted} style={{ lineHeight: isRTL ? 22 : 19 }}>
                    {t.publicNoteBody(listing.checked_at ? formatDay(listing.checked_at, lang) : '', !!listing.website)}
                  </T>
                </View>
              </Appear>
            ) : null}

            {others.length > 0 ? (
              <Appear delay={300} style={{ gap: 12, marginTop: 6 }}>
                <SectionTitle>{t.moreFamilies}</SectionTitle>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16, direction: isRTL ? 'rtl' : 'ltr' }} contentContainerStyle={{ gap: 10, paddingHorizontal: 16 }}>
                  {others.map((l) => <PhotoTile key={l.id} listing={l} width={156} height={176} />)}
                </ScrollView>
              </Appear>
            ) : null}

            <Press
              accessibilityRole="link"
              scale={0.98}
              onPress={() => {
                track('update_request_tap', { listing_id: listing.id, lang });
                openWhatsApp(TEAM_WHATSAPP, t.waUpdate(listing.name_en));
              }}>
              <T size={14} color={G.muted} style={styles.update}>{t.updateListing}</T>
            </Press>
          </View>
        </View>
      </Animated.ScrollView>

      <StickyHeader y={y} name={name} listing={listing} />

      <View pointerEvents="box-none" style={[styles.barWrap, { paddingBottom: Math.max(insets.bottom, 12) + 4 }]}>
        <Animated.View style={[styles.bar, { direction: isRTL ? 'rtl' : 'ltr' }, { animationName: KF.slideUp, animationDuration: D.slow, animationDelay: 120, animationTimingFunction: CSS_OUT, animationFillMode: 'backwards' }]}>
          {circles}
          {primary ? (
            <Press accessibilityLabel={primary.a11y} onPress={primary.onPress} scale={0.97} hover={1.015} style={styles.orderWrap}>
              <Gradient style={styles.order}>
                {primary.glyph}
                <T w={700} size={16} numberOfLines={1}>{primary.label}</T>
              </Gradient>
            </Press>
          ) : null}
        </Animated.View>
      </View>
    </SafeAreaView>
  );
}

/** A tile is narrow: long values get a smaller size, and a long single word smaller still so it never breaks mid-word. */
function tileSize(value: string) {
  const longestWord = Math.max(...value.split(/\s+/).map((w) => w.length));
  return longestWord > 9 ? 14 : value.length > 12 ? 15 : 17;
}

/** Says whose photo this is; a licensed photo links to its source page. */
function PhotoCredit({ listing, kind }: { listing: Listing; kind: PhotoKind }) {
  const { t } = useI18n();
  const text =
    kind === 'owner'
      ? listing.photo_permission ? t.photoOwner : t.photoOwnerPending
      : kind === 'licensed' && listing.photo_credit ? t.photoLicensed(listing.photo_credit) : t.photoStock;
  const page = kind === 'licensed' ? listing.photo_page : undefined;
  const line = <T size={12} color={G.soft} style={page ? { textDecorationLine: 'underline' } : undefined}>{text}</T>;
  return page ? <Press accessibilityRole="link" onPress={() => openLink(page)} scale={0.98} style={{ alignSelf: 'flex-start' }}>{line}</Press> : line;
}

/** Back and save stay on screen; once the photo has scrolled away a solid bar with the seller's name fades in behind them. */
function StickyHeader({ y, name, listing }: { y: SharedValue<number>; name: string; listing: Listing }) {
  const { t, isRTL } = useI18n();
  const insets = useSafeAreaInsets();
  const { saved, flip } = useSaveToggle(listing.id);
  const solid = useAnimatedStyle(() => ({ opacity: interpolate(y.get(), [HERO - 150, HERO - 80], [0, 1], Extrapolation.CLAMP) }));
  const glass = useAnimatedStyle(() => ({ opacity: interpolate(y.get(), [HERO - 150, HERO - 80], [1, 0], Extrapolation.CLAMP) }));
  return (
    <View pointerEvents="box-none" style={styles.sticky}>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.stickyBg, solid]} />
      <View pointerEvents="box-none" style={[styles.stickyRow, { paddingTop: insets.top + 10, direction: isRTL ? 'rtl' : 'ltr' }]}>
        <Press accessibilityLabel={t.back} onPress={goBack} scale={0.88} hover={1.06} haptic="tap" hitSlop={6} style={styles.round}>
          <Animated.View style={[StyleSheet.absoluteFill, glass]}><Glass style={styles.roundFill} /></Animated.View>
          <Animated.View style={[StyleSheet.absoluteFill, styles.roundLight, solid]} />
          <RoundIcon y={y}><Icon name="arrow-left" size={20} color={G.cream} flip={isRTL} /></RoundIcon>
          <RoundIcon y={y} solid><Icon name="arrow-left" size={20} color={G.ink} flip={isRTL} /></RoundIcon>
        </Press>
        <Animated.View pointerEvents="none" style={[{ flex: 1, minWidth: 0 }, solid]}>
          <T w={700} size={17} numberOfLines={1} style={{ textAlign: 'center' }}>{name}</T>
        </Animated.View>
        <Press accessibilityLabel={t.save} accessibilityState={{ selected: saved }} onPress={flip} scale={0.88} hover={1.06} hitSlop={6} style={styles.round}>
          <Animated.View style={[StyleSheet.absoluteFill, glass]}><Glass style={styles.roundFill} /></Animated.View>
          <Animated.View style={[StyleSheet.absoluteFill, styles.roundLight, solid]} />
          <RoundIcon y={y}><SaveMark on={saved} color={G.cream} onColor={G.grad[0]} /></RoundIcon>
          <RoundIcon y={y} solid><SaveMark on={saved} color={G.ink} /></RoundIcon>
        </Press>
      </View>
    </View>
  );
}

/** One of the two icon colours in a header button: cream over the photo, ink over the solid bar. */
function RoundIcon({ y, solid, children }: { y: SharedValue<number>; solid?: boolean; children: React.ReactNode }) {
  const style = useAnimatedStyle(() => ({ opacity: interpolate(y.get(), [HERO - 150, HERO - 80], solid ? [0, 1] : [1, 0], Extrapolation.CLAMP) }));
  return <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.roundCenter, style]}>{children}</Animated.View>;
}

/** The page's shape while the seller loads. */
function ListingSkeleton() {
  const insets = useSafeAreaInsets();
  const { t, isRTL } = useI18n();
  return (
    <View style={styles.fill}>
      <View style={styles.column}>
        <Skeleton dark radius={0} style={[styles.hero, { height: HERO + insets.top }]} />
        <View style={styles.body}>
          <View style={styles.tiles}>
            {[0, 1, 2].map((i) => <Skeleton key={i} radius={24} style={{ flex: 1, height: 104 }} />)}
          </View>
          <Skeleton style={{ width: 130, height: 12 }} radius={6} />
          <View style={styles.offerRow}>
            {[92, 150, 120].map((w) => <Skeleton key={w} radius={18} style={{ width: w, height: 36 }} />)}
          </View>
          <Skeleton style={{ width: '100%', height: 14 }} radius={7} />
          <Skeleton style={{ width: '82%', height: 14 }} radius={7} />
          <Skeleton radius={26} style={{ height: 180 }} />
        </View>
      </View>
      <View style={[styles.sticky, styles.stickyRow, { paddingTop: insets.top + 10, direction: isRTL ? 'rtl' : 'ltr' }]}>
        <CircleButton icon="arrow-left" flip={isRTL} label={t.back} variant="glass" size={50} onPress={goBack} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: G.bg },
  column: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  hero: { borderBottomLeftRadius: 36, borderBottomRightRadius: 36, overflow: 'hidden', backgroundColor: G.ink2 },
  heroBottom: { position: 'absolute', left: 20, right: 20, bottom: 22, gap: 12 },
  tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
  areaChip: { height: 28, paddingHorizontal: 10 },
  title: { fontSize: 46, lineHeight: 46, letterSpacing: -1.8 },
  titleAr: { lineHeight: 62, letterSpacing: 0 },
  body: { padding: 16, gap: 18 },
  tiles: { flexDirection: 'row', gap: 8 },
  tile: { flex: 1, minHeight: 104, backgroundColor: G.card, borderRadius: 24, padding: 14, gap: 10 },
  tileValue: { lineHeight: 21 },
  eyebrow: { letterSpacing: 1, textTransform: 'uppercase' },
  offerRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  detailCard: { backgroundColor: G.card, borderRadius: 26, paddingHorizontal: 14 },
  detailRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  detailDivider: { borderTopWidth: 1, borderTopColor: G.bg },
  detailIcon: { width: 38, height: 38, borderRadius: 19, backgroundColor: G.bg, alignItems: 'center', justifyContent: 'center' },
  update: { textAlign: 'center', textDecorationLine: 'underline', paddingVertical: 8 },
  note: { flexDirection: 'row', gap: 12, alignItems: 'flex-start', backgroundColor: 'rgba(255,255,255,0.55)', borderRadius: 26, padding: 14 },
  noteIcon: { width: 38, height: 38, borderRadius: 19, backgroundColor: G.card, alignItems: 'center', justifyContent: 'center' },
  notice: { backgroundColor: G.card, borderRadius: 32, padding: 24, gap: 16, alignItems: 'center' },
  noticeIcon: { width: 60, height: 60, borderRadius: 30, backgroundColor: G.bg, alignItems: 'center', justifyContent: 'center' },
  sticky: { position: 'absolute', top: 0, left: 0, right: 0 },
  stickyBg: { backgroundColor: 'rgba(236,232,226,0.96)', borderBottomWidth: 1, borderBottomColor: G.line },
  stickyRow: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingBottom: 10 },
  round: { width: 50, height: 50, borderRadius: 25, overflow: 'hidden' },
  roundFill: { flex: 1 },
  roundLight: { backgroundColor: G.card, borderRadius: 25 },
  roundCenter: { alignItems: 'center', justifyContent: 'center' },
  barWrap: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 12, alignItems: 'center' },
  bar: {
    width: '100%', maxWidth: MaxContentWidth - 16, flexDirection: 'row', alignItems: 'center', gap: 8, padding: 8, borderRadius: 40, backgroundColor: G.navBg,
    shadowColor: '#000', shadowOpacity: 0.22, shadowRadius: 18, shadowOffset: { width: 0, height: 10 }, elevation: 10,
  },
  orderWrap: { flex: 1, borderRadius: 28 },
  order: { height: 56, borderRadius: 28, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingHorizontal: 16 },
});

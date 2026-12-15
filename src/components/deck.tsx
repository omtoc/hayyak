import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react';
import { Platform, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { Easing, Extrapolation, interpolate, useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { G } from '@/constants/theme';
import { shortPrice, typeLabel } from '@/data/kinds';
import type { Listing } from '@/data/types';
import { haptic } from '@/lib/haptics';
import { useI18n } from '@/lib/i18n';
import { callListing, openDirections, primaryContact } from '@/lib/contact';
import { cleanName, kmFromMoreeb, shareListing } from '@/lib/listing';
import { EASE_OUT, SPRING, SPRING_BOUNCY } from '@/lib/motion';
import { useNavSpace } from '@/lib/nav-space';
import { clock, openStatus, useNow } from '@/lib/open';
import { openOrder } from '@/lib/order';
import { Icon, WhatsAppGlyph } from './icons';
import { SaveMark, openListing, useSaveToggle } from './listing-card';
import { Press, Skeleton } from './motion';
import { Glass, Gradient, T } from './ui';
import { ListingImage } from './listing-image';

const CARD_MAX = 560;
const CARD_MIN = 380;
/** Space above the card: the header and the families strip, with their gaps. */
const ABOVE = 136;
/** How far each card behind the top one peeks out underneath it. */
const PEEK = 11;
/** Space below the card: two peeking cards and a margin before the nav. */
const BELOW = PEEK * 2 + 14;
const HINT_KEY = 'hayyak.hint.swipe';

/** As tall as the screen allows, so the whole stack sits between the header and the floating nav. */
export function useCardHeight(): number | string {
  const { height } = useWindowDimensions();
  const { top } = useSafeAreaInsets();
  const navSpace = useNavSpace();
  // On web CSS does the sizing from --app-h (the viewport, or the phone frame on wide screens),
  // so the server and the browser render the same HTML.
  if (Platform.OS === 'web') return `clamp(${CARD_MIN}px, calc(var(--app-h) - ${ABOVE + BELOW + navSpace}px), ${CARD_MAX}px)`;
  return Math.max(CARD_MIN, Math.min(CARD_MAX, height - top - ABOVE - BELOW - navSpace));
}

type CardHandle = { leave: (dir: 1 | -1) => void; nudge: () => void };

/**
 * Swipeable stack of seller cards.
 * `pos` is the deck's position as a decimal: 3.4 means card 3 is 40% of the way out,
 * and every card places itself from its distance to `pos`, so nothing jumps when a card leaves.
 */
export function Deck({ listings }: { listings: Listing[] }) {
  const { isRTL } = useI18n();
  const [index, setIndex] = useState(0);
  const pos = useSharedValue(0);
  const top = useRef<CardHandle>(null);
  const height = useCardHeight();
  const n = listings.length;
  const visible = Math.min(3, n);

  // First visit only: nudge the top card once to show that it moves.
  useEffect(() => {
    if (n < 2) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    AsyncStorage.getItem(HINT_KEY)
      .then((seen) => {
        if (seen) return;
        timer = setTimeout(() => {
          top.current?.nudge();
          AsyncStorage.setItem(HINT_KEY, '1').catch(() => {});
        }, 1500);
      })
      .catch(() => {});
    return () => clearTimeout(timer);
  }, [n]);

  const next = () => {
    haptic.thud();
    setIndex((i) => i + 1);
  };

  return (
    <View style={[styles.deck, { height: (typeof height === 'number' ? height + BELOW : `calc(${height} + ${BELOW}px)`) as number }]}>
      {/* Back to front, so the top card is drawn last. */}
      {Array.from({ length: visible }, (_, d) => index + visible - 1 - d).map((k) => (
        <DeckCard
          key={k}
          ref={k === index ? top : undefined}
          k={k}
          isTop={k === index}
          canSwipe={n > 1}
          listing={listings[k % n]}
          count={n}
          pos={pos}
          height={height}
          onGone={next}
          onSkip={() => top.current?.leave(isRTL ? 1 : -1)}
        />
      ))}
    </View>
  );
}

function DeckCard({ ref, k, isTop, canSwipe, listing, count, pos, height, onGone, onSkip }: {
  ref?: Ref<CardHandle>; k: number; isTop: boolean; canSwipe: boolean; listing: Listing; count: number;
  pos: SharedValue<number>; height: number | string; onGone: () => void; onSkip: () => void;
}) {
  const { t, pick, lang, isRTL } = useI18n();
  const { saved, flip } = useSaveToggle(listing.id);
  const x = useSharedValue(0);
  const width = useSharedValue(360);
  /** True from the start of a drag until just after it ends, so the release doesn't also count as a tap. */
  const dragging = useRef(false);
  const setDragging = (on: boolean) => {
    if (on) dragging.current = true;
    else setTimeout(() => (dragging.current = false), 140);
  };

  const leave = (dir: number) => {
    'worklet';
    x.set(withTiming(dir * (width.get() + 200), { duration: 300, easing: Easing.out(Easing.quad) }, (done) => {
      if (done) scheduleOnRN(onGone);
    }));
    pos.set(withTiming(k + 1, { duration: 280, easing: EASE_OUT }));
  };

  useImperativeHandle(ref, () => ({
    leave: (dir) => leave(dir),
    nudge: () => {
      x.set(withSequence(withTiming(isRTL ? 58 : -58, { duration: 340, easing: EASE_OUT }), withSpring(0, SPRING_BOUNCY)));
      pos.set(withSequence(withTiming(k + 0.3, { duration: 340, easing: EASE_OUT }), withSpring(k, SPRING)));
    },
  }));

  const pan = usePanGesture({
    enabled: isTop && canSwipe,
    // Sideways only: an up or down drag stays with the page scroll.
    activeOffsetX: [-12, 12],
    failOffsetY: [-14, 14],
    onActivate: () => {
      scheduleOnRN(setDragging, true);
    },
    onUpdate: (e) => {
      x.set(e.translationX);
      pos.set(k + Math.min(1, Math.abs(e.translationX) / (width.get() * 0.6)));
    },
    onDeactivate: (e) => {
      const far = Math.abs(e.translationX) > width.get() * 0.3 || Math.abs(e.velocityX) > 700;
      if (far && !e.canceled) {
        leave(e.translationX + e.velocityX * 0.08 > 0 ? 1 : -1);
      } else {
        x.set(withSpring(0, SPRING_BOUNCY));
        pos.set(withSpring(k, SPRING));
      }
    },
    onFinalize: () => {
      scheduleOnRN(setDragging, false);
    },
  });

  const cardStyle = useAnimatedStyle(() => {
    const away = k - pos.get();
    const tx = x.get();
    return {
      transform: [
        { translateX: tx },
        { translateY: interpolate(away, [0, 1, 2], [0, PEEK, PEEK * 2], Extrapolation.CLAMP) },
        { rotate: `${interpolate(tx, [-width.get(), 0, width.get()], [-7, 0, 7])}deg` },
        { scale: interpolate(away, [0, 1, 2], [1, 0.94, 0.88], Extrapolation.CLAMP) },
      ],
    };
  });
  const dimStyle = useAnimatedStyle(() => ({ opacity: interpolate(k - pos.get(), [0, 1, 2], [0, 0.42, 0.66], Extrapolation.CLAMP) }));
  const contentStyle = useAnimatedStyle(() => {
    const away = k - pos.get();
    return { opacity: interpolate(away, [0, 0.55], [1, 0], Extrapolation.CLAMP), transform: [{ translateY: interpolate(away, [0, 1], [0, 12], Extrapolation.CLAMP) }] };
  });

  const name = cleanName(pick(listing.name_en, listing.name_ar));
  const offers = pick(listing.offers_en, listing.offers_ar).slice(0, 3);
  const at = k % count;
  const now = useNow();
  const status = now ? openStatus(listing.schedule, now) : null;
  const km = kmFromMoreeb(listing);
  const kind = typeLabel(listing);
  // "Mezaira'a, Liwa" → "Mezaira'a": the chip pairs the place with its distance from the festival.
  const place = pick(listing.area_en, listing.area_ar).split(/[,،]/)[0].trim();
  const when = !status
    ? null
    : status.open
      ? status.allDay ? null : t.closesAt(clock(status.closes, lang))
      : status.opens != null ? (status.tomorrow ? t.opensTomorrow : t.opensAt)(clock(status.opens, lang)) : null;
  const meta = [pick(kind.en, kind.ar), when, shortPrice(listing, lang === 'ar')].filter(Boolean).join(' · ');
  const contact = primaryContact(listing);
  const primary =
    contact === 'whatsapp'
      ? { label: t.order, a11y: t.orderOnWhatsApp, glyph: <WhatsAppGlyph size={21} color={G.ink} />, onPress: () => openOrder(listing) }
      : contact === 'call'
        ? { label: t.call, a11y: t.callName(name), glyph: <Icon name="phone" size={21} color={G.ink} />, onPress: () => callListing(listing, lang) }
        : contact === 'map'
          ? { label: t.directions, a11y: t.directionsTo(name), glyph: <Icon name="directions" size={21} color={G.ink} flip={isRTL} />, onPress: () => openDirections(listing) }
          : null;
  const open = () => {
    if (!dragging.current) openListing(listing.id);
  };

  return (
    <GestureDetector gesture={pan} touchAction="pan-y">
      <Animated.View
        onLayout={(e) => width.set(e.nativeEvent.layout.width)}
        accessibilityElementsHidden={!isTop}
        importantForAccessibility={isTop ? 'auto' : 'no-hide-descendants'}
        style={[styles.card, { height: height as number }, cardStyle]}>
        <Pressable accessibilityRole="link" accessibilityLabel={name} disabled={!isTop} onPress={open} style={StyleSheet.absoluteFill}>
          <ListingImage listing={listing} style={StyleSheet.absoluteFill} contentFit="cover" priority={isTop ? 'high' : 'normal'} transition={isTop ? 0 : 200} />
          <LinearGradient colors={['rgba(23,20,15,0.45)', 'rgba(23,20,15,0)', 'rgba(23,20,15,0)', 'rgba(23,20,15,0.28)']} locations={[0, 0.26, 0.55, 1]} style={StyleSheet.absoluteFill} />
        </Pressable>

        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.dim, dimStyle]} />

        <Animated.View pointerEvents={isTop ? 'box-none' : 'none'} style={[StyleSheet.absoluteFill, contentStyle]}>
          {count > 1 && count <= 12 ? (
            <View pointerEvents="none" style={styles.segments}>
              {Array.from({ length: count }, (_, i) => (
                <View key={i} style={[styles.segment, i === at && styles.segmentOn]} />
              ))}
            </View>
          ) : null}

          {/* Open or closed on the left, where it is and how far from Tal Moreeb on the right. */}
          <View pointerEvents="none" style={styles.top}>
            {status ? (
              <View style={[styles.topChip, styles.whiteChip]}>
                <View style={[styles.dot, { backgroundColor: status.open ? G.green : G.soft }]} />
                <T w={600} size={13} numberOfLines={1} style={styles.chipText}>{status.open ? (status.allDay ? t.open24 : t.openNow) : t.closedNow}</T>
              </View>
            ) : null}
            <Glass style={[styles.topChip, styles.placeChip]}>
              <Icon name={km != null ? 'path' : 'pin'} size={15} color={G.cream} />
              <T w={500} size={13} color={G.cream} numberOfLines={1} style={styles.chipText}>
                {km != null ? `${place} · ${t.km(km)}` : place}
              </T>
            </Glass>
          </View>

          <View pointerEvents="box-none" style={styles.plateWrap}>
            <View style={styles.plate}>
              <Pressable accessibilityRole="link" accessibilityLabel={name} disabled={!isTop} onPress={open} style={styles.plateText}>
                <T w={700} numberOfLines={2} style={[styles.title, isRTL && styles.titleAr]}>{name}</T>
                <T w={500} size={13} color={G.muted} numberOfLines={1}>{meta}</T>
                {offers.length ? <T size={13} color={G.soft} numberOfLines={1}>{offers.join(' · ')}{listing.sample ? ` · ${t.demo}` : ''}</T> : null}
              </Pressable>
              <View style={styles.actions}>
                {canSwipe ? (
                  <Press accessibilityLabel={t.skip} onPress={onSkip} haptic="tap" scale={0.86} hover={1.06} style={styles.round}>
                    <Icon name="x" size={20} color={G.ink} />
                  </Press>
                ) : null}
                <Press accessibilityLabel={t.save} accessibilityState={{ selected: saved }} onPress={flip} scale={0.86} hover={1.06} style={styles.round}>
                  <SaveMark on={saved} size={20} color={G.ink} />
                </Press>
                <Press accessibilityLabel={t.share} onPress={() => shareListing(listing, t.shareText(name), t.linkCopied)} haptic="tap" scale={0.86} hover={1.06} style={styles.round}>
                  <Icon name="share" size={20} color={G.ink} />
                </Press>
                {primary ? (
                  <Press accessibilityLabel={primary.a11y} onPress={primary.onPress} scale={0.96} hover={1.02} style={styles.orderWrap}>
                    <Gradient style={styles.order}>
                      {primary.glyph}
                      <T w={700} size={16} numberOfLines={1}>{primary.label}</T>
                    </Gradient>
                  </Press>
                ) : null}
              </View>
            </View>
          </View>
        </Animated.View>
      </Animated.View>
    </GestureDetector>
  );
}

/** The deck's shape while listings load. */
export function DeckSkeleton() {
  const height = useCardHeight();
  return (
    <View style={[styles.deck, { height: (typeof height === 'number' ? height + BELOW : `calc(${height} + ${BELOW}px)`) as number }]}>
      <Skeleton dark radius={36} style={[styles.card, { height: height as number }]} />
      <View style={[styles.skeletonInner, { height: height as number }]}>
        <View style={styles.top}>
          <Skeleton dark style={{ width: 104, height: 36 }} radius={18} />
          <Skeleton dark style={{ width: 150, height: 36 }} radius={18} />
        </View>
        <View style={styles.plateWrap}>
          <View style={[styles.plate, { gap: 10 }]}>
            <Skeleton style={{ width: '72%', height: 24 }} radius={8} />
            <Skeleton style={{ width: '56%', height: 12 }} radius={6} />
            <Skeleton style={{ width: '64%', height: 12 }} radius={6} />
            <Skeleton style={{ width: '100%', height: 52, marginTop: 6 }} radius={26} />
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  deck: { position: 'relative' },
  card: { position: 'absolute', top: 0, left: 0, right: 0, borderRadius: 36, overflow: 'hidden', backgroundColor: G.ink2, transformOrigin: 'bottom' },
  dim: { backgroundColor: G.ink },
  segments: { position: 'absolute', top: 12, left: 22, right: 22, flexDirection: 'row', gap: 4 },
  segment: { flex: 1, height: 3, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.32)' },
  segmentOn: { backgroundColor: '#FFFFFF' },
  // Both chips share one height and centre line; the status chip never shrinks, the place chip truncates instead.
  top: { position: 'absolute', top: 28, left: 16, right: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  topChip: { height: 36, borderRadius: 18, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 6 },
  placeChip: { flexShrink: 1, minWidth: 0 },
  whiteChip: { flexShrink: 0, backgroundColor: G.card },
  chipText: { lineHeight: 18, includeFontPadding: false, flexShrink: 1 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  // The white plate keeps the facts readable whatever the photo behind it.
  plateWrap: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: 8 },
  plate: { backgroundColor: G.card, borderRadius: 30, padding: 14, paddingTop: 16, gap: 14 },
  plateText: { gap: 4, paddingHorizontal: 4 },
  title: { fontSize: 24, lineHeight: 27, letterSpacing: -0.7, color: G.ink },
  titleAr: { lineHeight: 36, letterSpacing: 0 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  round: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', backgroundColor: G.bg },
  orderWrap: { flex: 1, borderRadius: 26 },
  // Tight padding so the label still fits beside three round buttons on a 360px phone.
  order: { height: 52, borderRadius: 26, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, paddingHorizontal: 10 },
  skeletonInner: { position: 'absolute', top: 0, left: 0, right: 0 },
});

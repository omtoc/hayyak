import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { fontFor } from '@/constants/fonts';
import { G } from '@/constants/theme';
import type { Listing } from '@/data/types';
import { openWhatsApp, track } from '@/lib/api';
import { haptic } from '@/lib/haptics';
import { useI18n } from '@/lib/i18n';
import { callListing, formatPhone } from '@/lib/contact';
import { cleanName } from '@/lib/listing';
import { CSS_BACK, CSS_OUT, D, EASE_OUT, KF, SPRING } from '@/lib/motion';
import { closeOrder, composeOrder, useOrderTarget, type OrderDraft } from '@/lib/order';
import { toast } from '@/lib/toast';
import { Icon, WhatsAppGlyph } from './icons';
import { Press } from './motion';
import { CircleButton, Gradient, T } from './ui';
import { ListingImage } from './listing-image';

/** Far enough below the screen that the sheet is hidden before it has been measured. */
const OFFSCREEN = 1200;

/** Mounted once at the root. Shows the order sheet for whichever seller was last opened. */
export function OrderSheetHost() {
  const target = useOrderTarget();
  // Keep the last seller mounted while the sheet slides away.
  const [last, setLast] = useState<{ listing: Listing; visit: number } | null>(null);
  if (target && target !== last?.listing) setLast({ listing: target, visit: (last?.visit ?? 0) + 1 });
  useEffect(() => {
    if (target || !last) return;
    const id = setTimeout(() => setLast(null), 360);
    return () => clearTimeout(id);
  }, [target, last]);
  if (!last) return null;
  return <OrderSheet key={last.visit} listing={last.listing} open={!!target} />;
}

function OrderSheet({ listing, open }: { listing: Listing; open: boolean }) {
  const { t, pick, lang, isRTL } = useI18n();
  const insets = useSafeAreaInsets();
  // Camp delivery, or any delivery the business advertises: the visitor asks whether it reaches them.
  const delivers = listing.delivers_to_camps || !!listing.delivery_areas_en;
  const [draft, setDraft] = useState<OrderDraft>({ items: [], people: 2, when: 'today', how: delivers ? 'deliver' : 'pickup', note: '' });
  const y = useSharedValue(OFFSCREEN);
  const height = useSharedValue(OFFSCREEN);

  useEffect(() => {
    y.set(open ? withSpring(0, SPRING) : withTiming(height.get() + 60, { duration: 260, easing: EASE_OUT }));
  }, [open, y, height]);

  const drag = usePanGesture({
    activeOffsetY: [-1000, 8],
    onUpdate: (e) => {
      y.set(Math.max(0, e.translationY));
    },
    onDeactivate: (e) => {
      if (e.translationY > 110 || e.velocityY > 800) scheduleOnRN(closeOrder);
      else y.set(withSpring(0, SPRING));
    },
  });

  const panelStyle = useAnimatedStyle(() => ({ transform: [{ translateY: y.get() }] }));

  const name = cleanName(pick(listing.name_en, listing.name_ar));
  const offers = pick(listing.offers_en, listing.offers_ar);
  const message = composeOrder(listing, draft, lang);
  const set = <K extends keyof OrderDraft>(k: K, v: OrderDraft[K]) => setDraft((d) => ({ ...d, [k]: v }));
  const toggleItem = (i: number) => set('items', draft.items.includes(i) ? draft.items.filter((x) => x !== i) : [...draft.items, i].sort((a, b) => a - b));

  const send = () => {
    haptic.success();
    track('whatsapp_tap', { listing_id: listing.id, lang });
    // Demo sellers have no real number: WhatsApp then asks who to send the message to.
    openWhatsApp(listing.sample ? '' : listing.whatsapp, message);
    closeOrder();
    toast(t.orderSent, { icon: 'check-circle' });
  };

  return (
    <View pointerEvents={open ? 'auto' : 'none'} style={[StyleSheet.absoluteFill, styles.host]} accessibilityViewIsModal>
      <Animated.View style={[StyleSheet.absoluteFill, styles.backdrop, { opacity: open ? 1 : 0, transitionProperty: 'opacity', transitionDuration: D.base, animationName: KF.fade, animationDuration: D.base }]}>
        <Pressable accessibilityLabel={t.close} onPress={closeOrder} style={StyleSheet.absoluteFill} />
      </Animated.View>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} pointerEvents="box-none" style={styles.avoid}>
        <Animated.View onLayout={(e) => height.set(e.nativeEvent.layout.height)} style={[styles.panel, { direction: isRTL ? 'rtl' : 'ltr' }, panelStyle]}>
          <GestureDetector gesture={drag}>
            <View style={styles.head}>
              <View style={styles.handle} />
              <View style={styles.headRow}>
                <ListingImage listing={listing} style={styles.avatar} contentFit="cover" />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <T w={700} size={20} style={{ letterSpacing: -0.4 }}>{t.orderTitle}</T>
                  <T size={14} color={G.muted} numberOfLines={1}>{t.orderFrom(name)}</T>
                </View>
                <CircleButton icon="x" label={t.close} size={44} iconSize={18} onPress={closeOrder} />
              </View>
            </View>
          </GestureDetector>

          <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={styles.body}>
            {offers.length > 0 ? (
              <Field label={t.whatLabel}>
                <View style={styles.wrapRow}>
                  {offers.map((o, i) => {
                    const on = draft.items.includes(i);
                    return (
                      <Press key={o} onPress={() => toggleItem(i)} haptic="select" scale={0.94} accessibilityRole="checkbox" aria-checked={on} style={[styles.pick, on && styles.pickOn]}>
                        {on ? (
                          <Animated.View style={{ animationName: KF.pop, animationDuration: 280, animationTimingFunction: CSS_BACK }}>
                            <Icon name="check" size={15} color={G.cream} />
                          </Animated.View>
                        ) : null}
                        <T w={500} size={14} color={on ? G.cream : G.ink} style={{ flexShrink: 1 }}>{o}</T>
                      </Press>
                    );
                  })}
                </View>
              </Field>
            ) : null}

            <Field label={t.peopleLabel}>
              <View style={styles.stepper}>
                <CircleButton icon="minus" label={t.fewer} size={46} haptic="select" onPress={() => set('people', Math.max(1, draft.people - 1))} />
                <Animated.View key={draft.people} style={[styles.count, { animationName: KF.pop, animationDuration: 260, animationTimingFunction: CSS_BACK }]}>
                  <T w={700} size={26} style={{ textAlign: 'center' }}>{draft.people}</T>
                </Animated.View>
                <CircleButton icon="plus" label={t.more} size={46} haptic="select" onPress={() => set('people', Math.min(60, draft.people + 1))} />
              </View>
            </Field>

            <Field label={t.whenLabel}>
              <Segmented
                value={draft.when}
                onChange={(v) => set('when', v)}
                options={[['today', t.today], ['tomorrow', t.tomorrow], ['later', t.anotherDay]]}
              />
            </Field>

            <Field label={t.whereLabel}>
              {delivers ? (
                <Segmented value={draft.how} onChange={(v) => set('how', v)} options={[['deliver', t.deliverOpt], ['pickup', t.pickUpOpt]]} />
              ) : (
                <View style={styles.fixed}>
                  <Icon name="pin" size={18} color={G.muted} />
                  <T w={500} size={15}>{t.pickUpOpt}</T>
                </View>
              )}
            </Field>

            <Field label={t.noteLabel}>
              <TextInput
                value={draft.note}
                onChangeText={(v) => set('note', v)}
                placeholder={t.notePlaceholder}
                placeholderTextColor={G.faint}
                multiline
                maxLength={280}
                style={[styles.note, { fontFamily: fontFor(400, isRTL), textAlign: isRTL ? 'right' : 'left' }]}
              />
            </Field>

            <Field label={t.previewLabel}>
              <View style={styles.bubble}>
                <T size={14} color={G.cream} style={styles.bubbleText}>{message}</T>
              </View>
              {listing.sample ? <T size={12} color={G.soft}>{t.demoOrderNote}</T> : null}
              {listing.verified === false && !listing.sample ? (
                <View style={styles.public}>
                  <Icon name="info" size={16} color={G.muted} />
                  <View style={{ flex: 1, gap: 6 }}>
                    <T size={12} color={G.muted}>{t.publicWaNote}</T>
                    {listing.phone ? (
                      <Press accessibilityRole="link" accessibilityLabel={t.callInstead} onPress={() => callListing(listing, lang)} scale={0.97} style={{ alignSelf: 'flex-start' }}>
                        <T w={600} size={13} style={{ textDecorationLine: 'underline' }}>{t.callInstead} · {formatPhone(listing.phone)}</T>
                      </Press>
                    ) : null}
                  </View>
                </View>
              ) : null}
            </Field>
          </ScrollView>

          <View style={[styles.foot, { paddingBottom: Math.max(insets.bottom, 14) }]}>
            <Press accessibilityLabel={t.sendOnWhatsApp} onPress={send} scale={0.97} hover={1.01} style={styles.sendWrap}>
              <Gradient style={styles.send}>
                <WhatsAppGlyph size={22} color={G.ink} />
                <T w={700} size={16}>{t.sendOnWhatsApp}</T>
              </Gradient>
            </Press>
          </View>
        </Animated.View>
      </KeyboardAvoidingView>
    </View>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: 10 }}>
      <T w={600} size={12} color={G.muted} style={styles.eyebrow}>{label}</T>
      {children}
    </View>
  );
}

/** Pill of equal options with a white marker that slides to the chosen one. */
function Segmented<V extends string>({ value, onChange, options }: { value: V; onChange: (v: V) => void; options: [V, string][] }) {
  const { isRTL } = useI18n();
  const at = Math.max(0, options.findIndex(([v]) => v === value));
  return (
    <View accessibilityRole="radiogroup" style={styles.track}>
      {/* The rail is the track minus its padding, so the marker's own width is exactly one option. */}
      <View pointerEvents="none" style={styles.rail}>
        <Animated.View
          style={[
            styles.thumb,
            { width: `${100 / options.length}%` },
            { transform: [{ translateX: `${(isRTL ? -1 : 1) * at * 100}%` }], transitionProperty: 'transform', transitionDuration: 360, transitionTimingFunction: CSS_OUT },
          ]}
        />
      </View>
      {options.map(([v, label]) => (
        <Press key={v} onPress={() => onChange(v)} haptic="select" scale={0.96} accessibilityRole="radio" aria-checked={v === value} style={styles.option}>
          <T w={v === value ? 700 : 500} size={14} color={v === value ? G.ink : G.muted} numberOfLines={1} style={{ textAlign: 'center' }}>{label}</T>
        </Press>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  host: { zIndex: 40, justifyContent: 'flex-end' },
  backdrop: { backgroundColor: 'rgba(23,20,15,0.5)' },
  avoid: { flex: 1, justifyContent: 'flex-end' },
  panel: { maxHeight: '92%', backgroundColor: G.bg, borderTopLeftRadius: 36, borderTopRightRadius: 36, overflow: 'hidden' },
  head: { paddingHorizontal: 16, paddingBottom: 12 },
  handle: { alignSelf: 'center', width: 42, height: 5, borderRadius: 3, backgroundColor: G.line, marginTop: 10, marginBottom: 14 },
  headRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: G.line },
  body: { paddingHorizontal: 16, paddingTop: 6, paddingBottom: 18, gap: 22 },
  eyebrow: { letterSpacing: 1, textTransform: 'uppercase' },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pick: { maxWidth: '100%', flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 9, borderRadius: 22, borderWidth: 1, borderColor: G.line, backgroundColor: G.card },
  pickOn: { backgroundColor: G.ink, borderColor: G.ink },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', backgroundColor: G.card, borderRadius: 999, padding: 6 },
  count: { minWidth: 56 },
  track: { flexDirection: 'row', backgroundColor: G.line, borderRadius: 999, padding: 4 },
  rail: { position: 'absolute', top: 4, bottom: 4, left: 4, right: 4 },
  thumb: { height: '100%', alignSelf: 'flex-start', borderRadius: 999, backgroundColor: G.card, shadowColor: G.ink, shadowOpacity: 0.08, shadowRadius: 8, shadowOffset: { width: 0, height: 3 } },
  option: { flex: 1, height: 44, borderRadius: 999, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 },
  fixed: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: G.card, borderRadius: 22, paddingHorizontal: 16, height: 52, alignSelf: 'flex-start' },
  note: { minHeight: 88, backgroundColor: G.card, borderRadius: 22, paddingHorizontal: 16, paddingVertical: 14, fontSize: 15, lineHeight: 22, color: G.ink, textAlignVertical: 'top', outlineStyle: 'none' } as object,
  bubble: { alignSelf: 'flex-start', maxWidth: '100%', backgroundColor: G.ink, borderRadius: 24, borderBottomLeftRadius: 8, paddingHorizontal: 16, paddingVertical: 13 },
  bubbleText: { lineHeight: 22 },
  public: { flexDirection: 'row', gap: 8, alignItems: 'flex-start', backgroundColor: G.card, borderRadius: 18, padding: 12 },
  foot: { paddingHorizontal: 16, paddingTop: 12, backgroundColor: G.bg, borderTopWidth: 1, borderTopColor: G.line },
  sendWrap: { borderRadius: 30 },
  send: { height: 60, borderRadius: 30, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
});

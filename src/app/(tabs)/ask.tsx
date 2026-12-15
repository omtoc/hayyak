import { useLocalSearchParams } from 'expo-router';
import type { GenerateMetadataFunction } from 'expo-router/server';
import { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Icon, Orb, WhatsAppGlyph } from '@/components/icons';
import { ListingRow, PhotoTile } from '@/components/listing-card';
import { Appear, Press, PulseDot, TypingDots } from '@/components/motion';
import { Chip, CircleButton, Gradient, LangToggle, Logo, T } from '@/components/ui';
import { fontFor } from '@/constants/fonts';
import { G, MaxContentWidth } from '@/constants/theme';
import type { Listing, SearchResponse } from '@/data/types';
import { api } from '@/lib/api';
import { haptic } from '@/lib/haptics';
import { useI18n, type Lang } from '@/lib/i18n';
import { useKeyboardOpen } from '@/lib/keyboard';
import { callListing, openDirections, primaryContact } from '@/lib/contact';
import { cleanName } from '@/lib/listing';
import { useListings } from '@/lib/listings';
import { CSS_BACK, CSS_OUT, D } from '@/lib/motion';
import { useNavSpace } from '@/lib/nav-space';
import { openOrder } from '@/lib/order';
import { ListingImage } from '@/components/listing-image';

export const generateMetadata: GenerateMetadataFunction = () => ({
  title: 'Ask Hayyak · Find a local business in your own words',
  description: 'Say what you are after, where you are staying and for how many. Hayyak suggests real places in Al Dhafra.',
});

type Msg =
  | { id: number; role: 'user'; text: string; time: string }
  | { id: number; role: 'ai'; lang: Lang; time: string; query: string; result?: SearchResponse; error?: boolean };

const EXAMPLES = {
  en: ['Emirati breakfast with harees', 'Dates to take home as a gift', 'Rent a caravan at Tal Moreeb'],
  ar: ['فطور إماراتي مع هريس', 'تمور آخذها معي هدية', 'تأجير كرفان في تل مرعب'],
};

const clock = (lang: Lang) => new Date().toLocaleTimeString(lang === 'ar' ? 'ar-AE' : 'en-US', { hour: 'numeric', minute: '2-digit' });

export default function Ask() {
  const { q } = useLocalSearchParams<{ q?: string }>();
  const { t, lang, isRTL } = useI18n();
  const navSpace = useNavSpace();
  const keyboardOpen = useKeyboardOpen();
  const { locals } = useListings();
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const seq = useRef(0);
  const ready = text.trim().length > 0 && !busy;

  const ask = (raw: string) => {
    const query = raw.trim();
    if (!query || busy) return;
    haptic.tap();
    setText('');
    setBusy(true);
    const userMsg: Msg = { id: ++seq.current, role: 'user', text: query, time: clock(lang) };
    const aiId = ++seq.current;
    setMsgs((m) => [...m, userMsg]);
    api
      .search(query, lang)
      .then((result) => {
        haptic.select();
        setMsgs((m) => [...m, { id: aiId, role: 'ai', lang, time: clock(lang), query, result }]);
      })
      .catch(() => {
        haptic.warn();
        setMsgs((m) => [...m, { id: aiId, role: 'ai', lang, time: clock(lang), query, error: true }]);
      })
      .finally(() => setBusy(false));
  };

  // A question handed over from another screen (?q=...) starts the chat.
  const handed = useRef<string | undefined>(undefined);
  const askRef = useRef(ask);
  useEffect(() => {
    askRef.current = ask;
  });
  useEffect(() => {
    if (!q || q === handed.current) return;
    handed.current = q;
    const id = setTimeout(() => askRef.current(q), 0);
    return () => clearTimeout(id);
  }, [q]);

  return (
    <SafeAreaView edges={['left', 'right']} style={styles.fill}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <View style={{ flex: 1, direction: isRTL ? 'rtl' : 'ltr' }}>
          <Header locals={locals} canReset={msgs.length > 0 && !busy} onReset={() => setMsgs([])} />
          <ScrollView
            ref={scroll}
            onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: true })}
            contentContainerStyle={styles.thread}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}>
            <AiBubble>
              <T w={600} size={16}>{t.askTitle}</T>
              <T size={15} color={G.muted}>{t.askHint}</T>
              <View style={styles.examples}>
                {EXAMPLES[lang].map((ex) => <Chip key={ex} label={ex} onPress={() => ask(ex)} />)}
              </View>
            </AiBubble>
            {msgs.map((m) =>
              m.role === 'user' ? (
                <Appear key={m.id} kind="riseSmall" style={{ gap: 6 }}>
                  <View style={[styles.userBubble, isRTL ? styles.userBubbleRtl : null]}>
                    <T size={15} color={G.cream}>{m.text}</T>
                  </View>
                  <T size={11} color={G.soft} style={{ textAlign: isRTL ? 'left' : 'right' }}>{m.time}</T>
                </Appear>
              ) : (
                <AiAnswer key={m.id} msg={m} onRetry={() => ask(m.query)} canRetry={!busy} />
              ),
            )}
            {busy ? <Thinking /> : null}
          </ScrollView>

          <View style={[styles.composer, { paddingBottom: keyboardOpen ? 12 : navSpace + 12 }]}>
            <View style={styles.inputPill}>
              <Orb size={24} />
              <TextInput
                value={text}
                onChangeText={setText}
                onSubmitEditing={() => ask(text)}
                placeholder={t.askPlaceholder}
                placeholderTextColor={G.soft}
                returnKeyType="send"
                submitBehavior="submit"
                accessibilityLabel={t.askTitle}
                style={[styles.input, { fontFamily: fontFor(400, isRTL), textAlign: isRTL ? 'right' : 'left' }]}
              />
            </View>
            <Press accessibilityLabel={t.search} disabled={!ready} dim={false} onPress={() => ask(text)} scale={0.9} hover={1.05} style={styles.sendWrap}>
              <View style={[styles.send, styles.sendIdle]}>
                <Icon name="send" size={22} color={G.faint} flip={isRTL} />
              </View>
              {/* The sunset fill fades in over the idle button once there is something to send. */}
              <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: ready ? 1 : 0, transform: [{ scale: ready ? 1 : 0.6 }], transitionProperty: ['opacity', 'transform'], transitionDuration: D.base, transitionTimingFunction: CSS_BACK }]}>
                <Gradient style={styles.send}><Icon name="send" size={22} color={G.ink} flip={isRTL} /></Gradient>
              </Animated.View>
            </Press>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function Header({ locals, canReset, onReset }: { locals: Listing[]; canReset: boolean; onReset: () => void }) {
  const { t } = useI18n();
  return (
    <View style={styles.header}>
      <SafeAreaView edges={['top']}>
        <View style={styles.headerInner}>
          <View style={styles.headerRow}>
            <LangToggle dark />
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Logo size={28} color={G.cream} />
              <View style={styles.aiTag}>
                <Orb size={18} />
                <T w={700} size={13} color={G.cream}>AI</T>
              </View>
            </View>
            <Animated.View pointerEvents={canReset ? 'auto' : 'none'} style={{ opacity: canReset ? 1 : 0, transform: [{ scale: canReset ? 1 : 0.7 }], transitionProperty: ['opacity', 'transform'], transitionDuration: D.base, transitionTimingFunction: CSS_OUT }}>
              <CircleButton icon="note-pencil" label={t.newChat} variant="dark" onPress={onReset} />
            </Animated.View>
          </View>
          <View style={styles.headerRow}>
            <View style={{ flexDirection: 'row' }}>
              {locals.slice(0, 3).map((l, i) => (
                <ListingImage key={l.id} listing={l} style={[styles.avatar, i > 0 && { marginStart: -12 }]} contentFit="cover" transition={200} />
              ))}
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <PulseDot />
                <T w={500} size={15} color={G.cream}>{t.answersFrom}</T>
              </View>
              <T size={13} color={G.faint}>{t.localSellersCount(locals.length)}</T>
            </View>
          </View>
        </View>
      </SafeAreaView>
    </View>
  );
}

function AiBubble({ children }: { children: React.ReactNode }) {
  return (
    <View style={styles.aiRow}>
      <View style={styles.aiAvatar}><Orb size={24} /></View>
      <View style={styles.aiBubble}>{children}</View>
    </View>
  );
}

/** Shown while the search runs: bouncing dots and a line that says what is happening. */
function Thinking() {
  const { t } = useI18n();
  const [step, setStep] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setStep((s) => s + 1), 1700);
    return () => clearInterval(id);
  }, []);
  return (
    <Appear kind="riseSmall">
      <AiBubble>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <TypingDots color={G.grad[1]} />
          <Appear key={step} kind="fade" style={{ flex: 1 }}>
            <T size={15} color={G.muted}>{t.thinking[step % t.thinking.length]}</T>
          </Appear>
        </View>
      </AiBubble>
    </Appear>
  );
}

function AiAnswer({ msg, onRetry, canRetry }: { msg: Extract<Msg, { role: 'ai' }>; onRetry: () => void; canRetry: boolean }) {
  const { t, pick, lang, isRTL } = useI18n();
  if (msg.error || !msg.result) {
    return (
      <Appear kind="riseSmall">
        <AiBubble>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Icon name="warning-circle" size={18} color={G.dot} />
            <T size={15} style={{ flex: 1 }}>{t.error}</T>
          </View>
          <View style={{ alignSelf: 'flex-start' }}>
            <Chip label={t.retry} active onPress={canRetry ? onRetry : undefined} icon={<Icon name="arrow-clockwise" size={15} color={G.cream} />} />
          </View>
        </AiBubble>
      </Appear>
    );
  }
  const { local, alsoNearby, mode } = msg.result;
  const reason = (h: { reason_en?: string; reason_ar?: string }) => (lang === 'ar' ? h.reason_ar ?? h.reason_en : h.reason_en ?? h.reason_ar);
  const top = local[0]?.listing;
  const topName = top ? cleanName(pick(top.name_en, top.name_ar)) : '';
  // The closing button reaches the best match the way that business can be reached.
  const contact = top ? primaryContact(top) : 'none';
  const cta =
    !top || contact === 'none'
      ? null
      : contact === 'whatsapp'
        ? { label: t.orderFromName(topName), glyph: <WhatsAppGlyph size={22} color={G.ink} />, onPress: () => openOrder(top) }
        : contact === 'call'
          ? { label: t.callName(topName), glyph: <Icon name="phone" size={22} color={G.ink} />, onPress: () => callListing(top, lang) }
          : { label: t.directionsTo(topName), glyph: <Icon name="directions" size={22} color={G.ink} flip={isRTL} />, onPress: () => openDirections(top) };
  return (
    <View style={{ gap: 10 }}>
      <Appear kind="riseSmall">
        <AiBubble>
          <T w={600} size={15}>{local.length ? t.aiFound(local.length) : t.aiNone}</T>
          {local[0] && reason(local[0]) ? <T size={15} color={G.ink}>{reason(local[0])}</T> : null}
          {local.length > 0 ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ direction: isRTL ? 'rtl' : 'ltr' }} contentContainerStyle={{ gap: 8 }}>
              {local.map((h, i) => (
                <Appear key={h.listing.id} kind="pop" i={i} delay={120}>
                  <PhotoTile listing={h.listing} width={150} height={150} />
                </Appear>
              ))}
            </ScrollView>
          ) : null}
          <View style={styles.aiFoot}>
            <View style={styles.localFirst}>
              <Icon name="check" size={15} color={G.green} />
              <T w={500} size={12}>{t.localFirst}</T>
            </View>
            {mode === 'ai' ? <T size={11} color={G.soft}>{t.aiNote}</T> : null}
          </View>
        </AiBubble>
      </Appear>
      {local.slice(1).map((h, i) => (
        <Appear key={h.listing.id} i={i + 1} delay={160} style={styles.indent}><ListingRow listing={h.listing} reason={reason(h)} /></Appear>
      ))}
      {alsoNearby.length > 0 ? (
        <Appear i={local.length} delay={160} style={[styles.indent, { gap: 8 }]}>
          <T w={600} size={13} color={G.muted}>{t.alsoNearby}</T>
          {alsoNearby.map((h) => <ListingRow key={h.listing.id} listing={h.listing} reason={reason(h)} muted />)}
        </Appear>
      ) : null}
      {cta ? (
        <Appear i={local.length + 1} delay={160} style={styles.indent}>
          <Press accessibilityLabel={cta.label} onPress={cta.onPress} scale={0.97} hover={1.01} style={{ borderRadius: 29 }}>
            <Gradient style={styles.cta}>
              {cta.glyph}
              <T w={700} size={16} numberOfLines={1} style={{ flex: 1 }}>{cta.label}</T>
              <View style={styles.ctaArrow}><Icon name="arrow-right" size={18} color={G.cream} flip={isRTL} /></View>
            </Gradient>
          </Press>
        </Appear>
      ) : null}
      <T size={11} color={G.soft} style={styles.indent}>{msg.time}</T>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: G.bg },
  header: { backgroundColor: G.ink, borderBottomLeftRadius: 36, borderBottomRightRadius: 36 },
  headerInner: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center', paddingHorizontal: 16, paddingTop: 8, paddingBottom: 18, gap: 14 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  aiTag: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: G.ink2, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 },
  avatar: { width: 38, height: 38, borderRadius: 19, borderWidth: 2, borderColor: G.ink, backgroundColor: G.ink2 },
  thread: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center', padding: 16, gap: 14, paddingBottom: 24 },
  examples: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  userBubble: { alignSelf: 'flex-end', maxWidth: '85%', backgroundColor: G.ink, paddingHorizontal: 18, paddingVertical: 13, borderRadius: 26, borderBottomRightRadius: 8 },
  userBubbleRtl: { borderBottomRightRadius: 26, borderBottomLeftRadius: 8 },
  aiRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  aiAvatar: { width: 36, height: 36, borderRadius: 18, backgroundColor: G.card, alignItems: 'center', justifyContent: 'center' },
  aiBubble: { flex: 1, minWidth: 0, backgroundColor: G.card, borderRadius: 26, borderBottomStartRadius: 8, padding: 14, gap: 10 },
  aiFoot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' },
  localFirst: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: G.bg, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 },
  indent: { marginStart: 44 },
  cta: { height: 58, borderRadius: 29, flexDirection: 'row', alignItems: 'center', gap: 10, paddingStart: 18, paddingEnd: 6 },
  ctaArrow: { width: 46, height: 46, borderRadius: 23, backgroundColor: G.ink, alignItems: 'center', justifyContent: 'center' },
  composer: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center', flexDirection: 'row', gap: 10, paddingHorizontal: 16, paddingTop: 8 },
  inputPill: { flex: 1, height: 60, borderRadius: 30, backgroundColor: G.card, flexDirection: 'row', alignItems: 'center', gap: 10, paddingStart: 16, paddingEnd: 20 },
  input: { flex: 1, minWidth: 0, fontSize: 15, color: G.ink, height: 60, outlineStyle: 'none' } as object,
  sendWrap: { width: 60, height: 60, borderRadius: 30 },
  send: { width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center' },
  sendIdle: { backgroundColor: G.ink },
});

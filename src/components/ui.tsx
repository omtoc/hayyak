import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Platform, RefreshControl, ScrollView, StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import Svg, { Path } from 'react-native-svg';

import { fontFor, type Weight } from '@/constants/fonts';
import { G, MaxContentWidth } from '@/constants/theme';
import type { HapticKind } from '@/lib/haptics';
import { useI18n } from '@/lib/i18n';
import { useNavSpace } from '@/lib/nav-space';
import { Icon, type IconName } from './icons';
import { LOGO_AR, LOGO_EN } from './logo-paths';
import { Press } from './motion';

/** Page wrapper: safe area, centred phone-width column, RTL-aware direction, room for the floating nav. */
export function Screen({ children, scroll = true, nav = true, edges = ['top', 'left', 'right'], gap = 16, pad = 16, onRefresh }: {
  children: ReactNode; scroll?: boolean; nav?: boolean; edges?: ('top' | 'left' | 'right' | 'bottom')[]; gap?: number; pad?: number;
  /** Pull to refresh (phones). */
  onRefresh?: () => Promise<unknown>;
}) {
  const { isRTL } = useI18n();
  const navSpace = useNavSpace();
  const [refreshing, setRefreshing] = useState(false);
  const inner = <View style={[styles.column, { direction: isRTL ? 'rtl' : 'ltr', gap, paddingHorizontal: pad }, !scroll && { flex: 1 }]}>{children}</View>;
  return (
    <SafeAreaView style={styles.safe} edges={edges}>
      {scroll ? (
        <ScrollView
          contentContainerStyle={{ flexGrow: 1, paddingBottom: nav ? navSpace + 24 : 40 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          refreshControl={
            onRefresh && Platform.OS !== 'web' ? (
              <RefreshControl
                refreshing={refreshing}
                tintColor={G.grad[1]}
                colors={[G.grad[1]]}
                onRefresh={() => {
                  setRefreshing(true);
                  onRefresh().finally(() => setRefreshing(false));
                }}
              />
            ) : undefined
          }>
          {inner}
        </ScrollView>
      ) : inner}
    </SafeAreaView>
  );
}

/** Text in the right font for the current language. */
export function T({ style, children, numberOfLines, w = 400, size, color }: {
  style?: StyleProp<TextStyle>; children: ReactNode; numberOfLines?: number; w?: Weight; size?: number; color?: string;
}) {
  const { isRTL } = useI18n();
  return (
    <Text
      numberOfLines={numberOfLines}
      style={[
        styles.text,
        { fontFamily: fontFor(w, isRTL), textAlign: isRTL ? 'right' : 'left', writingDirection: isRTL ? 'rtl' : 'ltr' },
        size ? { fontSize: size, lineHeight: Math.round(size * (isRTL ? 1.5 : 1.3)) } : null,
        color ? { color } : null,
        style,
      ]}>
      {children}
    </Text>
  );
}

/** A number that counts up to its value, and again whenever the value changes. */
export function CountUp({ value, duration = 900, ...text }: { value: number | undefined; duration?: number; style?: StyleProp<TextStyle>; w?: Weight; size?: number; color?: string }) {
  const reduced = useReducedMotion();
  const [shown, setShown] = useState(0);
  const from = useRef(0);
  useEffect(() => {
    if (value == null) return;
    const start = from.current;
    const t0 = Date.now();
    let frame = 0;
    const tick = () => {
      const p = reduced ? 1 : Math.min(1, (Date.now() - t0) / duration);
      const eased = 1 - Math.pow(1 - p, 4);
      const now = Math.round(start + (value - start) * eased);
      from.current = now;
      setShown(now);
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, duration, reduced]);
  return <T {...text}>{value == null ? '–' : shown.toLocaleString('en-US')}</T>;
}

/** "hayyak." wordmark with the orange dot (Arabic: حيّاك.), drawn as vector outlines so it never depends on font loading. */
export function Logo({ size = 30, color = G.ink }: { size?: number; color?: string }) {
  const { lang } = useI18n();
  const L = lang === 'ar' ? LOGO_AR : LOGO_EN;
  const height = (size * L.h) / L.upem;
  return (
    <View accessible accessibilityRole="header" accessibilityLabel={lang === 'ar' ? 'حيّاك' : 'hayyak'}>
      <Svg width={(height * L.w) / L.h} height={height} viewBox={L.viewBox}>
        <Path d={L.main} fill={color} />
        <Path d={L.dot} fill={G.dot} />
      </Svg>
    </View>
  );
}

/** The sunset gradient fill (120°). */
export function Gradient({ style, children }: { style?: StyleProp<ViewStyle>; children?: ReactNode }) {
  return (
    <LinearGradient colors={G.grad} locations={G.gradLocations} start={{ x: 0, y: 0.15 }} end={{ x: 1, y: 0.85 }} style={style}>
      {children}
    </LinearGradient>
  );
}

/** Frosted dark glass for chips that sit on photos. */
export function Glass({ style, children, radius = 999 }: { style?: StyleProp<ViewStyle>; children?: ReactNode; radius?: number }) {
  if (Platform.OS === 'web') {
    // CSS backdrop-filter respects the border radius; BlurView on web draws a square behind it.
    return <View style={[styles.glassInner, { borderRadius: radius, overflow: 'hidden' }, WEB_GLASS, style]}>{children}</View>;
  }
  return (
    <View style={[{ borderRadius: radius, overflow: 'hidden' }, style]}>
      <BlurView intensity={30} tint="dark" style={StyleSheet.absoluteFill} />
      <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(23,20,15,0.12)' }]} />
      <View style={styles.glassInner}>{children}</View>
    </View>
  );
}

const WEB_GLASS = { backgroundColor: 'rgba(23,20,15,0.24)', backdropFilter: 'blur(14px)', WebkitBackdropFilter: 'blur(14px)' } as ViewStyle;

/** Round icon button: light (white), dark (ink ring), glass (on photos) or gradient. */
export function CircleButton({ icon, label, onPress, variant = 'light', size = 48, iconSize = 20, flip, color, haptic = 'tap', selected }: {
  icon: IconName; label: string; onPress?: () => void; variant?: 'light' | 'dark' | 'glass' | 'gradient'; size?: number; iconSize?: number; flip?: boolean; color?: string;
  haptic?: HapticKind; selected?: boolean;
}) {
  const ic = color ?? (variant === 'dark' || variant === 'glass' ? G.cream : G.ink);
  const base: ViewStyle = { width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' };
  const content = <Icon name={icon} size={iconSize} color={ic} flip={flip} />;
  return (
    <Press accessibilityLabel={label} accessibilityState={selected === undefined ? undefined : { selected }} onPress={onPress} hitSlop={6} scale={0.88} hover={1.06} haptic={haptic} style={{ borderRadius: size / 2 }}>
      {variant === 'glass' ? (
        <Glass style={base}>{content}</Glass>
      ) : variant === 'gradient' ? (
        <Gradient style={base}>{content}</Gradient>
      ) : (
        <View style={[base, variant === 'light' ? styles.circleLight : styles.circleDark]}>{content}</View>
      )}
    </Press>
  );
}

/** Primary pill. `gradient` = sunset CTA, `dark` = ink. `color` keeps the old solid-colour API working. */
export function Button({ label, onPress, color, style, disabled, variant = 'gradient', icon, height = 56, haptic = 'tap' }: {
  label: string; onPress: () => void; color?: string; style?: StyleProp<ViewStyle>; disabled?: boolean;
  variant?: 'gradient' | 'dark' | 'light'; icon?: ReactNode; height?: number; haptic?: HapticKind;
}) {
  const { isRTL } = useI18n();
  const txtColor = color ? '#fff' : variant === 'dark' ? G.cream : G.ink;
  const inner = (
    <View style={[styles.buttonInner, { height }]}>
      {icon}
      <Text numberOfLines={1} style={[styles.buttonText, { color: txtColor, fontFamily: fontFor(700, isRTL) }]}>{label}</Text>
    </View>
  );
  return (
    <Press disabled={disabled} onPress={onPress} haptic={haptic} scale={0.97} hover={1.015} style={[{ borderRadius: height / 2, overflow: 'hidden' }, style]}>
      {color ? <View style={{ backgroundColor: color }}>{inner}</View>
        : variant === 'gradient' ? <Gradient>{inner}</Gradient>
        : <View style={{ backgroundColor: variant === 'dark' ? G.ink : G.card }}>{inner}</View>}
    </Press>
  );
}

export function Chip({ label, onPress, active, tone = 'light', icon }: {
  label: string; onPress?: () => void; active?: boolean; tone?: 'light' | 'glass' | 'dark'; icon?: ReactNode;
}) {
  const txt = tone === 'light' && !active ? G.ink : G.cream;
  const body = (
    <View style={styles.chipInner}>
      {icon}
      <T w={500} size={14} color={txt} style={{ flexShrink: 1 }}>{label}</T>
    </View>
  );
  const wrap = tone === 'glass'
    ? <Glass style={styles.glassChipBorder}>{body}</Glass>
    : <View style={[styles.chip, active ? { backgroundColor: G.ink, borderColor: G.ink } : tone === 'dark' && { backgroundColor: G.ink2, borderColor: G.ink2 }]}>{body}</View>;
  return onPress ? (
    <Press onPress={onPress} haptic="select" scale={0.95} accessibilityState={active === undefined ? undefined : { selected: active }} style={{ maxWidth: '100%', borderRadius: 22 }}>
      {wrap}
    </Press>
  ) : wrap;
}

export function Badge({ label, color, bg }: { label: string; color: string; bg: string }) {
  return (
    <View style={[styles.badge, { backgroundColor: bg }]}>
      <T w={600} size={12} color={color}>{label}</T>
    </View>
  );
}

/** Gradient "Local family" tag used on photos and cards. */
export function LocalTag({ label }: { label: string }) {
  return (
    <Gradient style={styles.localTag}>
      <T w={600} size={12} color={G.ink}>{label}</T>
    </Gradient>
  );
}

export function LangToggle({ dark }: { dark?: boolean }) {
  const { lang, setLang } = useI18n();
  return (
    <Press
      accessibilityLabel={lang === 'en' ? 'التبديل إلى العربية' : 'Switch to English'}
      onPress={() => setLang(lang === 'en' ? 'ar' : 'en')}
      haptic="select"
      scale={0.88}
      hover={1.06}
      hitSlop={6}
      style={[styles.lang, dark ? styles.circleDark : styles.circleLight]}>
      <Text style={{ fontFamily: lang === 'en' ? fontFor(700, true) : fontFor(700, false), fontSize: lang === 'en' ? 17 : 14, color: dark ? G.cream : G.ink, lineHeight: 22 }}>
        {lang === 'en' ? 'ع' : 'EN'}
      </Text>
    </Press>
  );
}

export const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

/** Header for inner pages: back button, logo, language toggle. */
export function TopBar({ back }: { back?: boolean }) {
  const { t, isRTL } = useI18n();
  return (
    <View style={styles.topBar}>
      {back ? <CircleButton icon="arrow-left" flip={isRTL} label={t.back} onPress={goBack} /> : <LangToggle />}
      <Press accessibilityRole="link" accessibilityLabel={t.home} onPress={() => router.replace('/')} scale={0.95}><Logo /></Press>
      {back ? <LangToggle /> : <View style={{ width: 48 }} />}
    </View>
  );
}

export function SectionTitle({ children, action, onAction }: { children: ReactNode; action?: string; onAction?: () => void }) {
  return (
    <View style={styles.section}>
      <T w={700} size={22} style={{ letterSpacing: -0.4, flexShrink: 1 }}>{children}</T>
      {action ? <Press onPress={onAction} hitSlop={10} scale={0.94}><T w={500} size={14} color={G.muted}>{action}</T></Press> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: G.bg },
  column: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  text: { color: G.ink, fontSize: 15, lineHeight: 22 },
  buttonInner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingHorizontal: 22 },
  buttonText: { fontSize: 16 },
  circleLight: { backgroundColor: G.card, shadowColor: G.ink, shadowOpacity: 0.06, shadowRadius: 12, shadowOffset: { width: 0, height: 6 } },
  circleDark: { backgroundColor: 'transparent', borderWidth: 1, borderColor: 'rgba(243,238,231,0.16)' },
  glassInner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, flexShrink: 1, minWidth: 0 },
  chip: { maxWidth: '100%', borderRadius: 22, borderWidth: 1, borderColor: G.line, backgroundColor: G.card },
  glassChipBorder: { maxWidth: '100%', borderWidth: 1, borderColor: 'rgba(243,238,231,0.35)' },
  chipInner: { maxWidth: '100%', flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 7 },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, alignSelf: 'flex-start' },
  localTag: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 999, alignSelf: 'flex-start' },
  lang: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 8 },
  section: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', gap: 12 },
});

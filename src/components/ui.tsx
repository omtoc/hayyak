import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, type TextStyle, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { C, MaxContentWidth } from '@/constants/theme';
import { useI18n } from '@/lib/i18n';

/** Page wrapper: safe area, centered column, RTL-aware direction. */
export function Screen({ children, scroll = true }: { children: ReactNode; scroll?: boolean }) {
  const { isRTL } = useI18n();
  const inner = <View style={[styles.column, { direction: isRTL ? 'rtl' : 'ltr' }]}>{children}</View>;
  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      {scroll ? <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">{inner}</ScrollView> : inner}
    </SafeAreaView>
  );
}

export function T({ style, children, numberOfLines }: { style?: TextStyle | TextStyle[]; children: ReactNode; numberOfLines?: number }) {
  const { isRTL } = useI18n();
  return (
    <Text numberOfLines={numberOfLines} style={[styles.text, { textAlign: isRTL ? 'right' : 'left', writingDirection: isRTL ? 'rtl' : 'ltr' }, style]}>
      {children}
    </Text>
  );
}

export function Button({ label, onPress, color = C.primary, style, disabled }: { label: string; onPress: () => void; color?: string; style?: ViewStyle; disabled?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.button, { backgroundColor: color, opacity: disabled ? 0.5 : pressed ? 0.85 : 1 }, style]}>
      <Text style={styles.buttonText}>{label}</Text>
    </Pressable>
  );
}

export function Badge({ label, color, bg }: { label: string; color: string; bg: string }) {
  return (
    <View style={[styles.badge, { backgroundColor: bg }]}>
      <Text style={[styles.badgeText, { color }]}>{label}</Text>
    </View>
  );
}

export function TopBar({ back }: { back?: boolean }) {
  const { t, lang, setLang } = useI18n();
  return (
    <View style={styles.topBar}>
      {back ? (
        <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} hitSlop={10}>
          <Text style={styles.link}>{lang === 'ar' ? '→' : '←'} {t.back}</Text>
        </Pressable>
      ) : (
        <Pressable onPress={() => router.replace('/')}>
          <Text style={styles.logo}>{t.appName}</Text>
        </Pressable>
      )}
      <Pressable onPress={() => setLang(lang === 'en' ? 'ar' : 'en')} style={styles.langToggle} accessibilityRole="button">
        <Text style={styles.langText}>{lang === 'en' ? 'العربية' : 'English'}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  scroll: { flexGrow: 1, paddingBottom: 48 },
  column: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center', paddingHorizontal: 16, gap: 16 },
  text: { color: C.text, fontSize: 15, lineHeight: 22 },
  button: { paddingVertical: 14, paddingHorizontal: 18, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  buttonText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, alignSelf: 'flex-start' },
  badgeText: { fontSize: 12, fontWeight: '700' },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 12 },
  logo: { fontSize: 26, fontWeight: '800', color: C.primary },
  link: { fontSize: 16, color: C.primary, fontWeight: '600' },
  langToggle: { borderWidth: 1, borderColor: C.border, backgroundColor: C.card, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999 },
  langText: { color: C.text, fontWeight: '600' },
});

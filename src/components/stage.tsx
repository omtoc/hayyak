import { useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { G } from '@/constants/theme';
import { useI18n } from '@/lib/i18n';
import { Logo, T } from './ui';

/**
 * Wide-screen introduction shown beside the phone frame.
 * It is always in the page and stays hidden below 900px by the stylesheet in +html.tsx,
 * so the server and the browser render the same HTML at every width.
 */
function Aside() {
  const { t, isRTL } = useI18n();
  return (
    <View nativeID="stage-aside" style={[styles.aside, { direction: isRTL ? 'rtl' : 'ltr' }]}>
      <Logo size={46} />
      <T w={700} style={[styles.title, isRTL && styles.titleAr]}>{t.stageDemoHeading}</T>
      <T size={18} color={G.muted} style={{ lineHeight: isRTL ? 32 : 28 }}>{t.gateBody}</T>
    </View>
  );
}

export const StageAside = Platform.OS === 'web' ? Aside : () => null;

/** Shown once over the whole page on the web: this is a demo, the native app is the real experience. */
function Gate() {
  const { t, isRTL } = useI18n();
  const [open, setOpen] = useState(true);
  if (!open) return null;
  return (
    <View style={[StyleSheet.absoluteFill, styles.gate, { direction: isRTL ? 'rtl' : 'ltr' }]} accessibilityViewIsModal>
      <View style={styles.gateCard}>
        <Logo size={34} />
        <T w={700} size={26} style={{ marginTop: 10, lineHeight: isRTL ? 42 : 32 }}>{t.stageDemoTitle}</T>
        <T size={16} color={G.muted} style={{ lineHeight: isRTL ? 30 : 24 }}>{t.gateBody}</T>
        <Pressable accessibilityRole="button" onPress={() => setOpen(false)} style={styles.gateButton}>
          <T w={700} size={16} color="#fff">{t.gateButton}</T>
        </Pressable>
      </View>
    </View>
  );
}

export const WebDemoGate = Platform.OS === 'web' ? Gate : () => null;

const styles = StyleSheet.create({
  aside: { width: 440, maxWidth: '44%', gap: 22 },
  title: { fontSize: 54, lineHeight: 56, letterSpacing: -2.2, marginTop: 14 },
  titleAr: { lineHeight: 78, letterSpacing: 0 },
  gate: { zIndex: 1000, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: 'rgba(23,20,15,0.72)' },
  gateCard: { width: '100%', maxWidth: 440, gap: 14, padding: 28, borderRadius: 28, backgroundColor: G.bg, alignItems: 'flex-start' },
  gateButton: { alignSelf: 'stretch', alignItems: 'center', paddingVertical: 16, borderRadius: 999, backgroundColor: G.ink, marginTop: 6 },
});

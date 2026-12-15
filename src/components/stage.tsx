import { Platform, StyleSheet, View } from 'react-native';

import { G } from '@/constants/theme';
import { useI18n } from '@/lib/i18n';
import { Icon, WhatsAppGlyph, type IconName } from './icons';
import { LangToggle, Logo, T } from './ui';

/**
 * Wide-screen introduction shown beside the phone frame.
 * It is always in the page and stays hidden below 900px by the stylesheet in +html.tsx,
 * so the server and the browser render the same HTML at every width.
 */
function Aside() {
  const { t, isRTL } = useI18n();
  const points: [IconName | 'wa', string][] = [
    ['chat-circle-dots', t.stagePointAsk],
    ['seal-check', t.stagePointLocal],
    ['wa', t.stagePointOrder],
  ];
  return (
    <View nativeID="stage-aside" style={[styles.aside, { direction: isRTL ? 'rtl' : 'ltr' }]}>
      <Logo size={46} />
      <T w={700} style={[styles.title, isRTL && styles.titleAr]}>{t.stageTitle}</T>
      <T size={18} color={G.muted} style={{ lineHeight: isRTL ? 32 : 28 }}>{t.tagline}</T>
      <View style={styles.points}>
        {points.map(([icon, text]) => (
          <View key={text} style={styles.point}>
            <View style={styles.pointIcon}>
              {icon === 'wa' ? <WhatsAppGlyph size={20} color={G.ink} /> : <Icon name={icon} size={22} color={G.ink} />}
            </View>
            <T w={500} size={16} style={{ flex: 1 }}>{text}</T>
          </View>
        ))}
      </View>
      <View style={styles.foot}>
        <LangToggle />
        <View style={styles.hint}>
          <Icon name="device-mobile" size={18} color={G.muted} />
          <T size={14} color={G.muted} style={{ flex: 1 }}>{t.stageHint}</T>
        </View>
      </View>
    </View>
  );
}

export const StageAside = Platform.OS === 'web' ? Aside : () => null;

const styles = StyleSheet.create({
  aside: { width: 440, maxWidth: '44%', gap: 22 },
  title: { fontSize: 54, lineHeight: 56, letterSpacing: -2.2, marginTop: 14 },
  titleAr: { lineHeight: 78, letterSpacing: 0 },
  points: { gap: 14, marginTop: 6 },
  point: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  pointIcon: { width: 46, height: 46, borderRadius: 23, backgroundColor: G.card, alignItems: 'center', justifyContent: 'center' },
  foot: { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 10 },
  hint: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
});

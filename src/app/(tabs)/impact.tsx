import { useFocusEffect } from 'expo-router';
import type { GenerateMetadataFunction } from 'expo-router/server';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedProps, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';

import { Icon, WhatsAppGlyph, type IconName } from '@/components/icons';
import { Appear, PulseDot, Skeleton } from '@/components/motion';
import { CountUp, Gradient, LangToggle, Logo, Screen, T } from '@/components/ui';
import { G } from '@/constants/theme';
import { api } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { EASE_OUT } from '@/lib/motion';

export const generateMetadata: GenerateMetadataFunction = () => ({
  title: 'Impact so far · Hayyak',
  description: 'Live counts of visitors, searches and order chats opened with local sellers in Al Dhafra.',
});

type Impact = Awaited<ReturnType<typeof api.impact>>;

const REFRESH_EVERY = 15_000;

export default function ImpactScreen() {
  const { t } = useI18n();
  const [data, setData] = useState<Impact | null>(null);

  const load = useCallback(() => api.impact().then(setData).catch(() => {}), []);
  // Live while the tab is open: refresh on entry, then every few seconds.
  useFocusEffect(
    useCallback(() => {
      load();
      const id = setInterval(load, REFRESH_EVERY);
      return () => clearInterval(id);
    }, [load]),
  );

  const small: [string, number | undefined, IconName][] = [
    [t.sellersReached, data?.sellers_reached, 'seal-check'],
    [t.visitors, data?.visitors, 'users'],
    [t.searches, data?.searches, 'search'],
  ];
  const share = data && data.whatsapp_taps > 0 ? Math.round((data.local_taps / data.whatsapp_taps) * 100) : undefined;

  return (
    <Screen onRefresh={load}>
      <View style={styles.header}>
        <LangToggle />
        <Logo size={28} />
        <View style={{ width: 48 }} />
      </View>
      <View style={{ gap: 6 }}>
        <T w={700} size={34} style={{ letterSpacing: -1 }}>{t.impact}</T>
        <T size={15} color={G.muted}>{t.impactNote}</T>
      </View>

      <Gradient style={styles.big}>
        <View style={styles.bigTop}>
          <View style={styles.bigIcon}><WhatsAppGlyph size={24} color={G.cream} /></View>
          <View style={styles.live}>
            <PulseDot color={G.ink} />
            <T w={600} size={12}>{t.live}</T>
          </View>
        </View>
        <CountUp value={data?.local_taps} w={700} color={G.ink} style={styles.bigNum} />
        <T w={600} size={16} color={G.ink}>{t.taps}</T>
      </Gradient>

      <View style={styles.grid}>
        {small.map(([label, n, icon], i) => (
          <Appear key={label} i={i} style={styles.tile}>
            <Icon name={icon} size={20} color={G.muted} />
            {data ? <CountUp value={n} w={700} style={styles.num} /> : <Skeleton style={{ width: 54, height: 34 }} radius={10} />}
            <T size={13} color={G.muted}>{label}</T>
          </Appear>
        ))}
      </View>

      <Appear i={3} style={styles.card}>
        {share != null ? <Ring pct={share} /> : <View style={styles.cardIcon}><Icon name="seal-check" size={22} color={G.ink} /></View>}
        <View style={{ flex: 1, gap: 4 }}>
          <T w={600} size={16}>{share != null ? t.localShare(share) : t.localFirst}</T>
          <T size={13} color={G.muted}>{t.localShareNote}</T>
        </View>
      </Appear>

      <Appear i={4} style={styles.card}>
        <View style={styles.cardIcon}><Icon name="info" size={22} color={G.ink} /></View>
        <View style={{ flex: 1, gap: 4 }}>
          <T w={600} size={16}>{t.howWeCount}</T>
          <T size={13} color={G.muted}>{t.howWeCountBody}</T>
        </View>
      </Appear>
    </Screen>
  );
}

const ACircle = Animated.createAnimatedComponent(Circle);

/** Small donut that fills to the share of order chats that went to local sellers. */
function Ring({ pct }: { pct: number }) {
  const size = 52;
  const stroke = 6;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const filled = useSharedValue(0);
  useEffect(() => {
    filled.set(withTiming(pct / 100, { duration: 900, easing: EASE_OUT }));
  }, [pct, filled]);
  const arc = useAnimatedProps(() => ({ strokeDashoffset: c * (1 - filled.get()) }));
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={G.line} strokeWidth={stroke} fill="none" />
        <ACircle cx={size / 2} cy={size / 2} r={r} stroke={G.grad[1]} strokeWidth={stroke} strokeLinecap="round" fill="none" strokeDasharray={`${c} ${c}`} animatedProps={arc} />
      </Svg>
      <T w={700} size={13}>{pct}%</T>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 8 },
  big: { borderRadius: 32, padding: 22, gap: 4 },
  bigTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  bigIcon: { width: 48, height: 48, borderRadius: 24, backgroundColor: G.ink, alignItems: 'center', justifyContent: 'center' },
  live: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: 'rgba(255,255,255,0.45)', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  bigNum: { fontSize: 72, lineHeight: 76, letterSpacing: -3 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tile: { flexGrow: 1, flexBasis: '30%', minWidth: 140, backgroundColor: G.card, borderRadius: 26, padding: 16, gap: 6 },
  num: { fontSize: 36, lineHeight: 40, letterSpacing: -1 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: G.card, borderRadius: 26, padding: 16 },
  cardIcon: { width: 52, height: 52, borderRadius: 26, backgroundColor: G.bg, alignItems: 'center', justifyContent: 'center' },
});

import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Screen, T, TopBar } from '@/components/ui';
import { C } from '@/constants/theme';
import { api } from '@/lib/api';
import { useI18n } from '@/lib/i18n';

type Impact = Awaited<ReturnType<typeof api.impact>>;

export default function ImpactScreen() {
  const { t } = useI18n();
  const [data, setData] = useState<Impact | null>(null);
  useEffect(() => {
    api.impact().then(setData).catch(() => {});
  }, []);
  const tiles: [string, number | undefined][] = [
    [t.taps, data?.local_taps],
    [t.sellersReached, data?.sellers_reached],
    [t.visitors, data?.visitors],
    [t.searches, data?.searches],
  ];
  return (
    <Screen>
      <TopBar back />
      <T style={{ fontSize: 26, fontWeight: '800' }}>{t.impact}</T>
      <View style={styles.grid}>
        {tiles.map(([label, n]) => (
          <View key={label} style={styles.tile}>
            <T style={styles.n}>{n ?? '–'}</T>
            <T style={styles.label}>{label}</T>
          </View>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  tile: { flexGrow: 1, flexBasis: '45%', backgroundColor: C.card, borderRadius: 16, padding: 18, borderWidth: 1, borderColor: C.border, gap: 4 },
  n: { fontSize: 36, fontWeight: '800', color: C.primary, lineHeight: 42 },
  label: { color: C.muted, fontSize: 14 },
});

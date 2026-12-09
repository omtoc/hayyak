import { Link, router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ListingCard } from '@/components/listing-card';
import { SearchBox } from '@/components/search-box';
import { Screen, T, TopBar } from '@/components/ui';
import { C } from '@/constants/theme';
import { CATEGORIES } from '@/data/categories';
import type { Listing } from '@/data/types';
import { api } from '@/lib/api';
import { useI18n } from '@/lib/i18n';

const EXAMPLES = {
  en: ['Emirati breakfast for 6, we\'re camping near Moreeb', 'Fresh rutab to take home', 'Home-cooked harees in Liwa'],
  ar: ['فطور إماراتي لـ٦ أشخاص، مخيمين قرب مرعب', 'رطب طازج آخذه معي', 'هريس بيتي في ليوا'],
};

export default function Home() {
  const { t, lang, pick } = useI18n();
  const [featured, setFeatured] = useState<Listing[]>([]);
  useEffect(() => {
    api.listings().then((r) => setFeatured(r.listings.filter((l) => l.kind === 'local').slice(0, 4))).catch(() => {});
  }, []);

  return (
    <Screen>
      <TopBar />
      <T style={styles.tagline}>{t.tagline}</T>
      <SearchBox />
      <View style={styles.chips}>
        <T style={styles.label}>{t.examples}:</T>
        {EXAMPLES[lang].map((ex) => (
          <Pressable key={ex} style={styles.chip} onPress={() => router.push({ pathname: '/search', params: { q: ex } })}>
            <T style={styles.chipText}>{ex}</T>
          </Pressable>
        ))}
      </View>

      <T style={styles.h2}>{t.browse}</T>
      <View style={styles.grid}>
        {CATEGORIES.map((c) => (
          <Link key={c.id} href={{ pathname: '/category/[id]', params: { id: c.id } }} asChild>
            <Pressable style={StyleSheet.flatten([styles.cat, { backgroundColor: c.color }])}>
              <T style={styles.catEmoji}>{c.emoji}</T>
              <T style={styles.catLabel}>{pick(c.en, c.ar)}</T>
            </Pressable>
          </Link>
        ))}
      </View>

      <T style={styles.h2}>{t.localSellers}</T>
      {featured.map((l) => (
        <ListingCard key={l.id} listing={l} />
      ))}

      <Link href="/impact" style={styles.footerLink}>
        <T style={{ color: C.primary, fontWeight: '600' }}>📊 {t.impact}</T>
      </Link>
    </Screen>
  );
}

const styles = StyleSheet.create({
  tagline: { fontSize: 18, lineHeight: 26, color: C.text },
  h2: { fontSize: 20, fontWeight: '800', marginTop: 8 },
  label: { color: C.muted, fontSize: 14 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
  chip: { backgroundColor: C.card, borderWidth: 1, borderColor: C.border, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  chipText: { fontSize: 13 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  cat: { flexGrow: 1, flexBasis: '30%', minWidth: 140, borderRadius: 16, padding: 14, gap: 4 },
  catEmoji: { fontSize: 28, lineHeight: 34 },
  catLabel: { fontWeight: '700' },
  footerLink: { alignSelf: 'center', marginTop: 12 },
});

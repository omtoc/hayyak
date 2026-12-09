import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet } from 'react-native';

import { ListingCard } from '@/components/listing-card';
import { SearchBox } from '@/components/search-box';
import { Screen, T, TopBar } from '@/components/ui';
import { C } from '@/constants/theme';
import type { SearchResponse } from '@/data/types';
import { api } from '@/lib/api';
import { useI18n } from '@/lib/i18n';

export default function Search() {
  const { q = '' } = useLocalSearchParams<{ q?: string }>();
  const { t, lang } = useI18n();
  const [result, setResult] = useState<SearchResponse | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!q) return;
    setResult(null);
    setError(false);
    api.search(q, lang).then(setResult).catch(() => setError(true));
    // Re-run only when the query changes, not when the language toggles.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  return (
    <Screen>
      <TopBar back />
      <SearchBox key={q} initial={q} />
      {error && <T style={{ color: C.primary }}>{t.error}</T>}
      {!result && !error && (
        <>
          <ActivityIndicator color={C.primary} />
          <T style={styles.muted}>{t.searching}</T>
        </>
      )}
      {result && (
        <>
          {result.mode === 'ai' && <T style={styles.muted}>✨ {t.aiNote}</T>}
          <T style={styles.h2}>{t.localSellers}</T>
          {result.local.length === 0 && <T style={styles.muted}>{t.noResults}</T>}
          {result.local.map((h) => (
            <ListingCard key={h.listing.id} listing={h.listing} reason={lang === 'ar' ? h.reason_ar : h.reason_en} />
          ))}
          {result.alsoNearby.length > 0 && (
            <>
              <T style={[styles.h2, styles.secondary]}>{t.alsoNearby}</T>
              {result.alsoNearby.map((h) => (
                <ListingCard key={h.listing.id} listing={h.listing} compact reason={lang === 'ar' ? h.reason_ar : h.reason_en} />
              ))}
            </>
          )}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  h2: { fontSize: 20, fontWeight: '800' },
  secondary: { color: C.muted, fontSize: 16, marginTop: 12 },
  muted: { color: C.muted, textAlign: 'center' },
});

import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator } from 'react-native';

import { ListingCard } from '@/components/listing-card';
import { Screen, T, TopBar } from '@/components/ui';
import { C } from '@/constants/theme';
import { CATEGORIES } from '@/data/categories';
import type { Listing } from '@/data/types';
import { api } from '@/lib/api';
import { useI18n } from '@/lib/i18n';

export default function Category() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, pick } = useI18n();
  const cat = CATEGORIES.find((c) => c.id === id);
  const [listings, setListings] = useState<Listing[] | null>(null);
  useEffect(() => {
    api.listings(id).then((r) => setListings(r.listings)).catch(() => setListings([]));
  }, [id]);

  const local = listings?.filter((l) => l.kind === 'local') ?? [];
  const nearby = listings?.filter((l) => l.kind === 'mainstream') ?? [];
  return (
    <Screen>
      <TopBar back />
      <T style={{ fontSize: 26, fontWeight: '800' }}>
        {cat?.emoji} {cat ? pick(cat.en, cat.ar) : ''}
      </T>
      {!listings && <ActivityIndicator color={C.primary} />}
      {local.map((l) => (
        <ListingCard key={l.id} listing={l} />
      ))}
      {nearby.length > 0 && <T style={{ color: C.muted, fontWeight: '800', marginTop: 12 }}>{t.alsoNearby}</T>}
      {nearby.map((l) => (
        <ListingCard key={l.id} listing={l} compact />
      ))}
    </Screen>
  );
}

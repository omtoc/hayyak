import { Image } from 'expo-image';
import { Link } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { categoryById } from '@/data/categories';
import type { Listing } from '@/data/types';
import { C } from '@/constants/theme';
import { openWhatsApp, track } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { Badge, Button, T } from './ui';

export function ListingPhoto({ listing, height }: { listing: Listing; height: number }) {
  const cat = categoryById(listing.category);
  if (listing.photo_url) {
    return <Image source={{ uri: listing.photo_url }} style={{ width: '100%', height, borderRadius: 12 }} contentFit="cover" />;
  }
  return (
    <View style={[styles.placeholder, { height, backgroundColor: cat.color }]}>
      <T style={{ fontSize: height / 2.6, lineHeight: height / 2 }}>{cat.emoji}</T>
    </View>
  );
}

export function orderOnWhatsApp(listing: Listing, t: ReturnType<typeof useI18n>['t'], lang: 'en' | 'ar', name: string) {
  track('whatsapp_tap', { listing_id: listing.id, lang });
  openWhatsApp(listing.whatsapp, t.waMessage(name));
}

export function ListingCard({ listing, reason, compact }: { listing: Listing; reason?: string; compact?: boolean }) {
  const { t, pick, lang } = useI18n();
  const name = pick(listing.name_en, listing.name_ar);
  const offers = pick(listing.offers_en, listing.offers_ar);
  return (
    <View style={[styles.card, compact && { opacity: 0.92 }]}>
      <Link href={{ pathname: '/listing/[id]', params: { id: listing.id } }} asChild>
        <Pressable style={{ gap: 10 }}>
          {!compact && <ListingPhoto listing={listing} height={150} />}
          <View style={styles.badges}>
            {listing.kind === 'local' && <Badge label={t.localBadge} color={C.local} bg={C.localSoft} />}
            {listing.delivers_to_camps && <Badge label={`⛺ ${t.deliversToCamps}`} color={C.primary} bg={C.primarySoft} />}
            {listing.sample && <Badge label={t.sample} color={C.muted} bg={C.border} />}
          </View>
          <T style={styles.name}>{name}</T>
          <T style={styles.area}>📍 {pick(listing.area_en, listing.area_ar)}</T>
          {reason ? <T style={styles.reason}>✨ {reason}</T> : <T numberOfLines={2}>{pick(listing.description_en, listing.description_ar)}</T>}
          {!compact && offers.length > 0 && <T style={styles.offers} numberOfLines={2}>{offers.join(' · ')}</T>}
        </Pressable>
      </Link>
      <Button label={`💬 ${t.orderOnWhatsApp}`} color={C.whatsapp} onPress={() => orderOnWhatsApp(listing, t, lang, name)} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: C.card, borderRadius: 16, padding: 14, gap: 12, borderWidth: 1, borderColor: C.border },
  placeholder: { width: '100%', borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  name: { fontSize: 18, fontWeight: '700' },
  area: { color: C.muted, fontSize: 14 },
  reason: { backgroundColor: C.primarySoft, padding: 8, borderRadius: 8, fontSize: 14 },
  offers: { color: C.muted, fontSize: 14 },
});

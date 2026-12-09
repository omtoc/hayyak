import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { ListingPhoto, orderOnWhatsApp } from '@/components/listing-card';
import { Badge, Button, Screen, T, TopBar } from '@/components/ui';
import { C } from '@/constants/theme';
import type { Listing } from '@/data/types';
import { TEAM_WHATSAPP, api, openWhatsApp, track } from '@/lib/api';
import { useI18n } from '@/lib/i18n';

export default function ListingScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, pick, lang } = useI18n();
  const [listing, setListing] = useState<Listing | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    api.listing(id).then((r) => setListing(r.listing)).catch(() => setError(true));
    track('listing_view', { listing_id: id });
  }, [id]);

  if (error) return <Screen><TopBar back /><T>{t.error}</T></Screen>;
  if (!listing) return <Screen><TopBar back /><ActivityIndicator color={C.primary} /></Screen>;

  const name = pick(listing.name_en, listing.name_ar);
  const rows: [string, string | undefined][] = [
    [t.area, pick(listing.area_en, listing.area_ar)],
    [t.price, pick(listing.price_note_en, listing.price_note_ar)],
    [t.hours, pick(listing.hours_en, listing.hours_ar)],
    [t.deliveryAreas, pick(listing.delivery_areas_en, listing.delivery_areas_ar)],
  ];
  return (
    <Screen>
      <TopBar back />
      <ListingPhoto listing={listing} height={220} />
      <View style={styles.badges}>
        {listing.kind === 'local' && <Badge label={t.localBadge} color={C.local} bg={C.localSoft} />}
        {listing.delivers_to_camps && <Badge label={`⛺ ${t.deliversToCamps}`} color={C.primary} bg={C.primarySoft} />}
        {listing.sample && <Badge label={t.sample} color={C.muted} bg={C.border} />}
      </View>
      <T style={styles.title}>{name}</T>
      <T>{pick(listing.description_en, listing.description_ar)}</T>

      <View style={styles.box}>
        <T style={styles.h3}>{t.offers}</T>
        {pick(listing.offers_en, listing.offers_ar).map((o) => (
          <T key={o}>• {o}</T>
        ))}
      </View>
      <View style={styles.box}>
        {rows.filter(([, v]) => v).map(([k, v]) => (
          <View key={k} style={{ gap: 2 }}>
            <T style={styles.k}>{k}</T>
            <T>{v}</T>
          </View>
        ))}
      </View>

      <Button label={`💬 ${t.orderOnWhatsApp}`} color={C.whatsapp} onPress={() => orderOnWhatsApp(listing, t, lang, name)} />
      <Pressable
        onPress={() => {
          track('update_request_tap', { listing_id: listing.id, lang });
          openWhatsApp(TEAM_WHATSAPP, t.waUpdate(listing.name_en));
        }}>
        <T style={styles.update}>{t.updateListing}</T>
      </Pressable>
    </Screen>
  );
}

const styles = StyleSheet.create({
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  title: { fontSize: 26, fontWeight: '800', lineHeight: 34 },
  box: { backgroundColor: C.card, borderRadius: 14, padding: 14, gap: 8, borderWidth: 1, borderColor: C.border },
  h3: { fontWeight: '800', fontSize: 16 },
  k: { color: C.muted, fontSize: 13, fontWeight: '700' },
  update: { color: C.primary, textAlign: 'center', textDecorationLine: 'underline', paddingVertical: 8 },
});

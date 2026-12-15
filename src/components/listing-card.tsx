import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { G } from '@/constants/theme';
import { categoryById } from '@/data/categories';
import type { Listing } from '@/data/types';
import { haptic } from '@/lib/haptics';
import { useI18n } from '@/lib/i18n';
import { cleanName } from '@/lib/listing';
import { CSS_BACK, KF } from '@/lib/motion';
import { openOrder } from '@/lib/order';
import { useSaved } from '@/lib/saved';
import { toast } from '@/lib/toast';
import { Icon, WhatsAppGlyph } from './icons';
import { Press, Skeleton } from './motion';
import { Button, T } from './ui';
import { ListingImage } from './listing-image';

export const openListing = (id: string) => router.push({ pathname: '/listing/[id]', params: { id } });

/** Save or unsave with touch feedback and a toast that can undo it. */
export function useSaveToggle(id: string) {
  const { isSaved, toggle } = useSaved();
  const { t } = useI18n();
  const saved = isSaved(id);
  const flip = () => {
    if (saved) haptic.tap();
    else haptic.success();
    toggle(id);
    toast(saved ? t.removedToast : t.savedToast, { icon: saved ? 'bookmark' : 'bookmark-fill', action: { label: t.undo, onPress: () => toggle(id) } });
  };
  return { saved, flip };
}

/** Gradient "Order on WhatsApp" pill with the ink WhatsApp glyph. Opens the order sheet. */
export function OrderButton({ listing, label, height = 56, style }: { listing: Listing; label?: string; height?: number; style?: object }) {
  const { t } = useI18n();
  return (
    <Button
      label={label ?? t.orderOnWhatsApp}
      height={height}
      style={style}
      icon={<WhatsAppGlyph size={height > 50 ? 22 : 18} color={G.ink} />}
      onPress={() => openOrder(listing)}
    />
  );
}

/** Bookmark that pops when it changes. */
export function SaveMark({ on, size = 20, color, onColor = G.dot }: { on: boolean; size?: number; color: string; onColor?: string }) {
  return (
    // Re-keying replays the pop each time the state flips.
    <Animated.View key={on ? 'on' : 'off'} style={{ animationName: KF.pop, animationDuration: 380, animationTimingFunction: CSS_BACK }}>
      <Icon name={on ? 'bookmark-fill' : 'bookmark'} size={size} color={on ? onColor : color} />
    </Animated.View>
  );
}

export function SaveToggle({ id, dark }: { id: string; dark?: boolean }) {
  const { t } = useI18n();
  const { saved, flip } = useSaveToggle(id);
  return (
    <Press accessibilityLabel={t.save} accessibilityState={{ selected: saved }} onPress={flip} hitSlop={10} scale={0.8} style={styles.save}>
      <SaveMark on={saved} color={dark ? G.cream : G.muted} />
    </Press>
  );
}

/** White row card: square photo, name, area, one line of why / what. */
export function ListingRow({ listing, reason, muted, km }: { listing: Listing; reason?: string; muted?: boolean; km?: number }) {
  const { t, pick } = useI18n();
  const name = cleanName(pick(listing.name_en, listing.name_ar));
  return (
    <Press accessibilityRole="link" accessibilityLabel={name} onPress={() => openListing(listing.id)} scale={0.975} hover={1.012} style={[styles.row, muted && styles.rowMuted]}>
      <ListingImage listing={listing} style={styles.rowPhoto} contentFit="cover" transition={200} />
      <View style={styles.rowBody}>
        <View style={styles.rowTop}>
          {listing.kind === 'local' ? <View style={styles.localDot} /> : null}
          <T w={600} size={12} color={G.muted} numberOfLines={1} style={{ flexShrink: 1 }}>
            {listing.kind === 'local' ? t.localBadge : pick(categoryById(listing.category).en, categoryById(listing.category).ar)}
          </T>
        </View>
        <T w={700} size={17} numberOfLines={1}>{name}</T>
        <T size={13} color={G.muted} numberOfLines={2}>{reason ?? pick(listing.description_en, listing.description_ar)}</T>
        <View style={styles.rowMeta}>
          <Icon name="pin" size={14} color={G.soft} />
          <T size={12} color={G.soft} numberOfLines={1} style={{ flexShrink: 1 }}>{pick(listing.area_en, listing.area_ar)}</T>
          {listing.delivers_to_camps ? (<><Icon name="tent" size={14} color={G.soft} /><T size={12} color={G.soft}>{t.camps}</T></>) : null}
          {km != null ? <T size={12} color={G.soft} style={{ flexShrink: 0 }}>· {t.km(km)}</T> : null}
        </View>
      </View>
      <SaveToggle id={listing.id} />
    </Press>
  );
}

/** The row's shape while listings load. */
export function ListingRowSkeleton() {
  return (
    <View style={styles.row}>
      <Skeleton style={styles.rowPhoto} radius={20} />
      <View style={[styles.rowBody, { gap: 9 }]}>
        <Skeleton style={{ width: '42%', height: 10 }} radius={5} />
        <Skeleton style={{ width: '74%', height: 16 }} radius={8} />
        <Skeleton style={{ width: '92%', height: 11 }} radius={6} />
        <Skeleton style={{ width: '56%', height: 11 }} radius={6} />
      </View>
    </View>
  );
}

/** Photo tile used in Ask results: photo with a white caption plate. */
export function PhotoTile({ listing, width = 150, height = 150 }: { listing: Listing; width?: number; height?: number }) {
  const { pick } = useI18n();
  const name = cleanName(pick(listing.name_en, listing.name_ar));
  return (
    <Press accessibilityRole="link" accessibilityLabel={name} onPress={() => openListing(listing.id)} scale={0.95} hover={1.02} style={{ width, height, borderRadius: 22, overflow: 'hidden', backgroundColor: G.line }}>
      <ListingImage listing={listing} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} />
      <LinearGradient colors={['transparent', 'rgba(23,20,15,0.35)']} style={StyleSheet.absoluteFill} />
      <View style={styles.plate}>
        <T w={700} size={13} numberOfLines={1}>{name}</T>
        <T size={11} color={G.muted} numberOfLines={1}>{pick(listing.price_note_en, listing.price_note_ar) ?? pick(listing.area_en, listing.area_ar)}</T>
      </View>
    </Press>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 14, padding: 10, paddingEnd: 6, backgroundColor: G.card, borderRadius: 26, alignItems: 'center' },
  rowMuted: { backgroundColor: 'rgba(255,255,255,0.55)' },
  rowPhoto: { width: 96, height: 96, borderRadius: 20, backgroundColor: G.line },
  rowBody: { flex: 1, gap: 3, minWidth: 0 },
  rowTop: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  rowMeta: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  localDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: G.dot },
  save: { padding: 8, alignSelf: 'flex-start', borderRadius: 20 },
  plate: { position: 'absolute', left: 8, right: 8, bottom: 8, backgroundColor: 'rgba(255,255,255,0.94)', borderRadius: 14, paddingHorizontal: 10, paddingVertical: 6 },
});

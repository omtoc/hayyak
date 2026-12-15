import { router } from 'expo-router';
import type { GenerateMetadataFunction } from 'expo-router/server';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, FadeOut, LinearTransition } from 'react-native-reanimated';

import { ListingRow, ListingRowSkeleton, SaveMark } from '@/components/listing-card';
import { Appear } from '@/components/motion';
import { Button, Gradient, LangToggle, Logo, Screen, T } from '@/components/ui';
import { G } from '@/constants/theme';
import type { Listing } from '@/data/types';
import { useI18n } from '@/lib/i18n';
import { useListings } from '@/lib/listings';
import { CSS_IN_OUT, EASE_OUT, KF } from '@/lib/motion';
import { useSaved } from '@/lib/saved';

export const generateMetadata: GenerateMetadataFunction = () => ({
  title: 'Saved sellers · Hayyak',
  description: 'The Al Dhafra sellers you kept for later.',
});

export default function Saved() {
  const { t } = useI18n();
  const { ids } = useSaved();
  const { all, refresh } = useListings();
  const saved = ids.map((id) => all?.find((l) => l.id === id)).filter((l): l is Listing => !!l);
  const loading = all === null && ids.length > 0;

  return (
    <Screen onRefresh={refresh}>
      <View style={styles.header}>
        <LangToggle />
        <Logo size={28} />
        <View style={{ width: 48 }} />
      </View>
      <View style={{ gap: 2 }}>
        <T w={700} size={34} style={{ letterSpacing: -1 }}>{t.savedTitle}</T>
        {saved.length > 0 ? <T size={15} color={G.muted}>{t.savedCount(saved.length)}</T> : null}
      </View>

      {loading ? (
        <View style={{ gap: 10 }}>{ids.slice(0, 4).map((id) => <ListingRowSkeleton key={id} />)}</View>
      ) : saved.length === 0 ? (
        <Appear style={styles.empty}>
          <View style={styles.art}>
            <View style={[styles.artCard, styles.artBack]} />
            <View style={[styles.artCard, styles.artMid]} />
            <Animated.View style={[styles.artCard, styles.artFront, { animationName: KF.float, animationDuration: 2600, animationIterationCount: 'infinite', animationDirection: 'alternate', animationTimingFunction: CSS_IN_OUT }]}>
              <Gradient style={styles.artFill}><SaveMark on size={30} color={G.ink} onColor={G.ink} /></Gradient>
            </Animated.View>
          </View>
          <T w={600} size={18} style={styles.center}>{t.savedEmptyTitle}</T>
          <T size={15} color={G.muted} style={styles.center}>{t.savedEmpty}</T>
          <Button label={t.browseHome} variant="dark" onPress={() => router.navigate('/')} style={{ alignSelf: 'stretch', marginTop: 4 }} />
        </Appear>
      ) : (
        <View style={{ gap: 10 }}>
          {saved.map((l) => (
            // Rows slide in, close the gap when one is removed, and fade out as they go.
            <Animated.View key={l.id} layout={LinearTransition.duration(280).easing(EASE_OUT)} entering={FadeInDown.duration(380).easing(EASE_OUT)} exiting={FadeOut.duration(180)}>
              <ListingRow listing={l} />
            </Animated.View>
          ))}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 8 },
  center: { textAlign: 'center' },
  empty: { backgroundColor: G.card, borderRadius: 32, padding: 24, paddingTop: 30, gap: 10, alignItems: 'center' },
  art: { width: 150, height: 128, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  artCard: { position: 'absolute', width: 86, height: 108, borderRadius: 22 },
  artBack: { backgroundColor: G.line, transform: [{ rotate: '-14deg' }, { translateX: -30 }] },
  artMid: { backgroundColor: '#E4DCD0', transform: [{ rotate: '11deg' }, { translateX: 30 }] },
  artFront: { overflow: 'hidden', shadowColor: '#E8677E', shadowOpacity: 0.35, shadowRadius: 16, shadowOffset: { width: 0, height: 10 } },
  artFill: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});

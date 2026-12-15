import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { G } from '@/constants/theme';
import { useI18n } from '@/lib/i18n';
import { CSS_OUT, D, KF } from '@/lib/motion';
import { dismissToast, useToast, type Toast } from '@/lib/toast';
import { Icon } from './icons';
import { Press } from './motion';
import { T } from './ui';

/** Shows the current toast above the nav. Mounted once, at the root. */
export function ToastHost() {
  const item = useToast();
  const insets = useSafeAreaInsets();
  const { isRTL } = useI18n();
  // Keep the last toast mounted so it can fade out after it has been dismissed.
  const [last, setLast] = useState<Toast | null>(null);
  if (item && item !== last) setLast(item);
  const shown = item ?? last;
  if (!shown) return null;
  return (
    <View pointerEvents="box-none" style={[styles.wrap, { bottom: Math.max(insets.bottom, 12) + 104 }]}>
      <Animated.View
        key={shown.id}
        accessibilityLiveRegion="polite"
        pointerEvents={item ? 'auto' : 'none'}
        style={[
          styles.pill,
          { direction: isRTL ? 'rtl' : 'ltr' },
          {
            opacity: item ? 1 : 0,
            transform: [{ translateY: item ? 0 : 8 }, { scale: item ? 1 : 0.96 }],
            transitionProperty: ['opacity', 'transform'],
            transitionDuration: D.base,
            transitionTimingFunction: CSS_OUT,
            animationName: KF.rise,
            animationDuration: 380,
            animationTimingFunction: CSS_OUT,
          },
        ]}>
        {shown.icon ? <Icon name={shown.icon} size={18} color={G.grad[0]} /> : null}
        <T w={500} size={14} color={G.cream} numberOfLines={2} style={{ flexShrink: 1 }}>{shown.text}</T>
        {shown.action ? (
          <Press
            hitSlop={10}
            scale={0.92}
            haptic="tap"
            onPress={() => {
              shown.action?.onPress();
              dismissToast();
            }}
            style={styles.action}>
            <T w={700} size={14} color={G.grad[0]}>{shown.action.label}</T>
          </Press>
        ) : null}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 16, right: 16, alignItems: 'center', zIndex: 50 },
  pill: {
    maxWidth: 420, flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: G.ink, borderRadius: 999,
    paddingVertical: 12, paddingHorizontal: 18,
    shadowColor: '#000', shadowOpacity: 0.28, shadowRadius: 18, shadowOffset: { width: 0, height: 10 }, elevation: 10,
  },
  action: { paddingStart: 6 },
});

import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { G } from '@/constants/theme';
import { useI18n } from '@/lib/i18n';
import { useKeyboardOpen } from '@/lib/keyboard';
import { CSS_BACK, CSS_OUT, D } from '@/lib/motion';
import { useNavBottom } from '@/lib/nav-space';
import { Icon, Orb, type IconName } from './icons';
import { Press } from './motion';
import { Gradient } from './ui';

const TABS: Record<string, { icon: IconName; active: IconName; label: 'home' | 'ask' | 'saved' | 'impact' }> = {
  index: { icon: 'house', active: 'house-fill', label: 'home' },
  ask: { icon: 'house', active: 'house', label: 'ask' },
  saved: { icon: 'bookmark', active: 'bookmark-fill', label: 'saved' },
  impact: { icon: 'chart', active: 'chart-fill', label: 'impact' },
};

const ITEM = 58;
const GAP = 8;
const PAD = 6;

/** Floating dark pill nav. The sunset marker slides to the active tab; Ask always shows the AI orb. */
export function FloatingNav({ state, navigateToTab }: BottomTabBarProps) {
  const bottom = useNavBottom();
  const { t, isRTL } = useI18n();
  // Step out of the way while the keyboard is up.
  const hidden = useKeyboardOpen();
  const routes = state.routes.filter((r) => TABS[r.name]);
  const activeKey = state.routes[state.index]?.key;
  const index = Math.max(0, routes.findIndex((r) => r.key === activeKey));
  return (
    <Animated.View
      pointerEvents={hidden ? 'none' : 'box-none'}
      style={[
        styles.wrap,
        { bottom },
        { opacity: hidden ? 0 : 1, transform: [{ translateY: hidden ? 120 : 0 }], transitionProperty: ['opacity', 'transform'], transitionDuration: D.base, transitionTimingFunction: CSS_OUT },
      ]}>
      <View accessibilityRole="tablist" style={[styles.pill, { direction: isRTL ? 'rtl' : 'ltr' }]}>
        <Animated.View
          pointerEvents="none"
          style={[
            styles.marker,
            // Pinned by a physical side: animated views don't mirror `start` when the direction comes from a style.
            isRTL ? { right: PAD } : { left: PAD },
            { transform: [{ translateX: (isRTL ? -1 : 1) * index * (ITEM + GAP) }], transitionProperty: 'transform', transitionDuration: 420, transitionTimingFunction: CSS_BACK },
          ]}>
          <Gradient style={styles.markerFill} />
        </Animated.View>
        {routes.map((route) => {
          const tab = TABS[route.name];
          const focused = route.key === activeKey;
          return (
            <Press
              key={route.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={tab.label === 'impact' ? t.impact : t[tab.label]}
              onPress={() => {
                if (!focused) navigateToTab(route.key);
              }}
              haptic="select"
              scale={0.86}
              hover={1.06}
              style={[styles.item, !focused && styles.idle]}>
              <Animated.View style={{ transform: [{ scale: focused ? 1.08 : 1 }], transitionProperty: 'transform', transitionDuration: 420, transitionTimingFunction: CSS_BACK }}>
                {route.name === 'ask' ? <Orb size={27} /> : <Icon name={focused ? tab.active : tab.icon} size={22} color={focused ? G.ink : G.cream} />}
              </Animated.View>
            </Press>
          );
        })}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  pill: {
    flexDirection: 'row', gap: GAP, padding: PAD, borderRadius: 999, backgroundColor: G.navBg,
    shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 20, shadowOffset: { width: 0, height: 10 }, elevation: 12,
  },
  marker: {
    position: 'absolute', top: PAD, width: ITEM, height: ITEM, borderRadius: ITEM / 2,
    shadowColor: '#E8677E', shadowOpacity: 0.45, shadowRadius: 12, shadowOffset: { width: 0, height: 6 },
  },
  markerFill: { flex: 1, borderRadius: ITEM / 2 },
  item: { width: ITEM, height: ITEM, borderRadius: ITEM / 2, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'transparent' },
  idle: { borderColor: 'rgba(243,238,231,0.14)' },
});

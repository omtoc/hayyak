import { LinearGradient } from 'expo-linear-gradient';
import { useState, type ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, View, type GestureResponderEvent, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';

import { G } from '@/constants/theme';
import { haptic, type HapticKind } from '@/lib/haptics';
import { CSS_BACK, CSS_OUT, D, KF, STAGGER } from '@/lib/motion';

const APressable = Animated.createAnimatedComponent(Pressable);

/**
 * On web the first screen arrives as server HTML, so anything in it must not replay an
 * entrance when the page hydrates. Everything mounted after that (data, later screens) animates.
 */
let live = Platform.OS !== 'web';
export const markLive = () => {
  live = true;
};
export const isLive = () => live;

type PressProps = Omit<PressableProps, 'style' | 'children'> & {
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  /** Scale while held down. */
  scale?: number;
  /** Scale under a mouse pointer (web). */
  hover?: number;
  haptic?: HapticKind;
  /** Fade when disabled. Turn off when the child shows its own disabled look. */
  dim?: boolean;
};

/** The app's one tappable surface: sinks when held, settles back with a small overshoot. */
export function Press({ children, style, scale = 0.96, hover = 1, haptic: kind, dim = true, onPress, onPressIn, onPressOut, onHoverIn, onHoverOut, disabled, ...rest }: PressProps) {
  const [down, setDown] = useState(false);
  const [over, setOver] = useState(false);
  const s = disabled ? 1 : down ? scale : over ? hover : 1;
  return (
    <APressable
      accessibilityRole="button"
      {...rest}
      disabled={disabled}
      onPressIn={(e: GestureResponderEvent) => {
        setDown(true);
        onPressIn?.(e);
      }}
      onPressOut={(e: GestureResponderEvent) => {
        setDown(false);
        onPressOut?.(e);
      }}
      onHoverIn={(e) => {
        setOver(true);
        onHoverIn?.(e);
      }}
      onHoverOut={(e) => {
        setOver(false);
        onHoverOut?.(e);
      }}
      onPress={(e: GestureResponderEvent) => {
        if (kind) haptic[kind]();
        onPress?.(e);
      }}
      style={[
        style,
        {
          transform: [{ scale: s }],
          opacity: disabled && dim ? 0.45 : 1,
          transitionProperty: ['transform', 'opacity'],
          transitionDuration: down ? D.tap : D.base,
          transitionTimingFunction: down ? 'ease-out' : CSS_BACK,
        },
      ]}>
      {children}
    </APressable>
  );
}

/** Content that rises into place. `i` staggers siblings so a list arrives as a wave. */
export function Appear({ children, i = 0, delay = 0, kind = 'rise', style }: {
  children?: ReactNode; i?: number; delay?: number; kind?: 'rise' | 'riseSmall' | 'fade' | 'pop'; style?: StyleProp<ViewStyle>;
}) {
  const reduced = useReducedMotion();
  const [animate] = useState(live);
  if (reduced || !animate) return <View style={style}>{children}</View>;
  return (
    <Animated.View
      style={[
        style,
        {
          animationName: KF[kind],
          animationDuration: D.slow,
          animationDelay: delay + Math.min(i, 8) * STAGGER,
          animationTimingFunction: CSS_OUT,
          animationFillMode: 'backwards',
        },
      ]}>
      {children}
    </Animated.View>
  );
}

/** Placeholder block with a slow sheen, shown while real content loads. */
export function Skeleton({ style, radius = 18, dark }: { style?: StyleProp<ViewStyle>; radius?: number; dark?: boolean }) {
  const reduced = useReducedMotion();
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[{ borderRadius: radius, overflow: 'hidden', backgroundColor: dark ? G.ink2 : G.line }, style]}>
      {reduced ? null : (
        <Animated.View style={[StyleSheet.absoluteFill, { animationName: KF.shimmer, animationDuration: 1400, animationIterationCount: 'infinite', animationTimingFunction: 'linear' }]}>
          <LinearGradient
            colors={dark ? ['rgba(255,255,255,0)', 'rgba(255,255,255,0.07)', 'rgba(255,255,255,0)'] : ['rgba(255,255,255,0)', 'rgba(255,255,255,0.6)', 'rgba(255,255,255,0)']}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
      )}
    </View>
  );
}

/** Three dots that take turns lifting: "the assistant is thinking". */
export function TypingDots({ color = G.muted, size = 7 }: { color?: string; size?: number }) {
  const reduced = useReducedMotion();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: size * 0.7, height: size * 2.4 }}>
      {[0, 1, 2].map((n) => (
        <Animated.View
          key={n}
          style={[
            { width: size, height: size, borderRadius: size / 2, backgroundColor: color, opacity: 0.3 },
            reduced ? null : { animationName: KF.dot, animationDuration: 1200, animationDelay: n * 160, animationIterationCount: 'infinite', animationTimingFunction: 'ease-in-out' },
          ]}
        />
      ))}
    </View>
  );
}

/** A dot with a ring that keeps expanding: "this is live". */
export function PulseDot({ color = G.green, size = 8 }: { color?: string; size?: number }) {
  const reduced = useReducedMotion();
  return (
    <View style={{ width: size, height: size }}>
      {reduced ? null : (
        <Animated.View
          style={{ position: 'absolute', width: size, height: size, borderRadius: size / 2, backgroundColor: color, animationName: KF.pulse, animationDuration: 2000, animationIterationCount: 'infinite', animationTimingFunction: 'ease-out' }}
        />
      )}
      <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color }} />
    </View>
  );
}

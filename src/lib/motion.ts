import { Easing, cubicBezier, type WithSpringConfig } from 'react-native-reanimated';

/**
 * One motion language for the whole app.
 * State changes use the CSS-style transition and animation props on Animated views
 * (real CSS on web, Reanimated's core on phones); gestures use shared values and springs.
 */

/** Durations in ms. */
export const D = { tap: 90, fast: 160, base: 260, slow: 460 } as const;

/** Decelerating curve for anything arriving on screen. */
export const EASE_OUT = Easing.bezier(0.16, 1, 0.3, 1);
export const EASE_IN_OUT = Easing.bezier(0.65, 0, 0.35, 1);

/** The same curves for the transition and animation props. */
export const CSS_OUT = cubicBezier(0.16, 1, 0.3, 1);
export const CSS_IN_OUT = cubicBezier(0.65, 0, 0.35, 1);
/** Settles with a small overshoot: used when something is released. */
export const CSS_BACK = cubicBezier(0.34, 1.45, 0.64, 1);

/** Springs are duration-based so they feel the same on every device. */
export const SPRING: WithSpringConfig = { duration: 380, dampingRatio: 0.86 };
export const SPRING_BOUNCY: WithSpringConfig = { duration: 460, dampingRatio: 0.62 };
export const SPRING_SOFT: WithSpringConfig = { duration: 560, dampingRatio: 1 };

/** Keyframes. With only `from` given, the element's own style is the end state. */
export const KF = {
  rise: { from: { opacity: 0, transform: [{ translateY: 16 }] } },
  riseSmall: { from: { opacity: 0, transform: [{ translateY: 8 }] } },
  fade: { from: { opacity: 0 } },
  pop: { from: { opacity: 0, transform: [{ scale: 0.86 }] } },
  slideUp: { from: { transform: [{ translateY: 120 }] } },
  shimmer: { from: { transform: [{ translateX: '-100%' }] }, to: { transform: [{ translateX: '100%' }] } },
  pulse: { '0%': { opacity: 1, transform: [{ scale: 1 }] }, '70%': { opacity: 0, transform: [{ scale: 2.6 }] }, '100%': { opacity: 0, transform: [{ scale: 2.6 }] } },
  dot: { '0%': { opacity: 0.3, transform: [{ translateY: 0 }] }, '30%': { opacity: 1, transform: [{ translateY: -4 }] }, '60%': { opacity: 0.3, transform: [{ translateY: 0 }] }, '100%': { opacity: 0.3, transform: [{ translateY: 0 }] } },
  float: { from: { transform: [{ translateY: 0 }] }, to: { transform: [{ translateY: -6 }] } },
} as const;

/** Gap between siblings that arrive one after another. */
export const STAGGER = 55;

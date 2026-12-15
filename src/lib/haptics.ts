import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

/** Touch feedback on phones. Silent on web, where a vibrating page feels like a bug. */
const on = Platform.OS !== 'web';
const run = (f: () => Promise<void>) => {
  if (on) f().catch(() => {});
};

export const haptic = {
  /** Moving between options: tabs, chips, steppers. */
  select: () => run(() => Haptics.selectionAsync()),
  /** A button that does something. */
  tap: () => run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)),
  /** A card landing, a sheet snapping. */
  thud: () => run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)),
  success: () => run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)),
  warn: () => run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)),
};

export type HapticKind = keyof typeof haptic;

import { useSafeAreaInsets } from 'react-native-safe-area-context';

/** Floating nav geometry, shared so content can always clear it. */
export const NAV_HEIGHT = 70;

/** Gap between the bottom of the screen and the nav (respects the home indicator). */
export function useNavBottom() {
  const insets = useSafeAreaInsets();
  return Math.max(insets.bottom, 12) + 8;
}

/** Total space the nav covers at the bottom of the screen. */
export function useNavSpace() {
  return useNavBottom() + NAV_HEIGHT;
}

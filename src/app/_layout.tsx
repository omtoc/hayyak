import { useFonts } from 'expo-font';
import { SplashScreen, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { markLive } from '@/components/motion';
import { OrderSheetHost } from '@/components/order-sheet';
import { StageAside, WebDemoGate } from '@/components/stage';
import { ToastHost } from '@/components/toast-host';
import { FONT_ASSETS } from '@/constants/fonts';
import { G } from '@/constants/theme';
import { track } from '@/lib/api';
import { I18nProvider } from '@/lib/i18n';
import { SavedProvider } from '@/lib/saved';

// Keep the splash up on phones until the fonts are ready, so text never flashes in the system font.
if (Platform.OS !== 'web') SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const [loaded, error] = useFonts(FONT_ASSETS);
  const ready = loaded || !!error;
  useEffect(() => {
    track('visit');
    // From here on, new content animates in (see components/motion).
    markLive();
  }, []);
  useEffect(() => {
    if (ready && Platform.OS !== 'web') SplashScreen.hideAsync().catch(() => {});
  }, [ready]);
  // On web the server already inlines the fonts, so rendering straight away keeps hydration in sync.
  if (!ready && Platform.OS !== 'web') return null;
  return (
    <GestureHandlerRootView style={styles.fill}>
      <I18nProvider>
        <SavedProvider>
          <StatusBar style="dark" />
          {/* On wide web screens the stylesheet in +html.tsx turns these two into a stage and a phone frame. */}
          <View nativeID="stage" style={styles.stage}>
            <StageAside />
            <View nativeID="app-frame" style={styles.fill}>
              <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: G.bg } }} />
              <OrderSheetHost />
              <ToastHost />
            </View>
            <WebDemoGate />
          </View>
        </SavedProvider>
      </I18nProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  stage: { flex: 1, backgroundColor: G.bg },
});

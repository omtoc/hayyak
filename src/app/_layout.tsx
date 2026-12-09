import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { C } from '@/constants/theme';
import { track } from '@/lib/api';
import { I18nProvider } from '@/lib/i18n';

export default function RootLayout() {
  useEffect(() => track('visit'), []);
  return (
    <I18nProvider>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg } }} />
    </I18nProvider>
  );
}

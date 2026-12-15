import { Tabs } from 'expo-router/js-tabs';

import { FloatingNav } from '@/components/floating-nav';
import { G } from '@/constants/theme';

export default function TabsLayout() {
  return (
    <Tabs tabBar={(props) => <FloatingNav {...props} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: G.bg } }}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="ask" />
      <Tabs.Screen name="saved" />
      <Tabs.Screen name="impact" />
    </Tabs>
  );
}

import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { C } from '@/constants/theme';
import { useI18n } from '@/lib/i18n';
import { Button } from './ui';

export function SearchBox({ initial = '' }: { initial?: string }) {
  const { t, isRTL } = useI18n();
  const [q, setQ] = useState(initial);
  const go = () => q.trim() && router.push({ pathname: '/search', params: { q: q.trim() } });
  return (
    <View style={styles.wrap}>
      <TextInput
        value={q}
        onChangeText={setQ}
        onSubmitEditing={go}
        placeholder={t.searchPlaceholder}
        placeholderTextColor={C.muted}
        returnKeyType="search"
        multiline={false}
        style={[styles.input, { textAlign: isRTL ? 'right' : 'left' }]}
      />
      <Button label={t.search} onPress={go} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 8 },
  input: { backgroundColor: C.card, borderWidth: 1, borderColor: C.border, borderRadius: 14, padding: 14, fontSize: 16, color: C.text },
});

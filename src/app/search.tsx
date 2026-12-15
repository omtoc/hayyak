import { Redirect, useLocalSearchParams } from 'expo-router';

/** Old /search?q= links now open the Ask Hayyak chat. */
export default function SearchRedirect() {
  const { q } = useLocalSearchParams<{ q?: string }>();
  return <Redirect href={q ? { pathname: '/ask', params: { q } } : '/ask'} />;
}

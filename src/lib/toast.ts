import { useSyncExternalStore } from 'react';

import type { IconName } from '@/components/icons';

/** A short confirmation that floats above the nav. One at a time; a new one replaces the old. */
export type Toast = { id: number; text: string; icon?: IconName; action?: { label: string; onPress: () => void } };

let current: Toast | null = null;
let seq = 0;
let timer: ReturnType<typeof setTimeout> | undefined;
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());

export function toast(text: string, opts: Omit<Toast, 'id' | 'text'> = {}) {
  clearTimeout(timer);
  current = { id: ++seq, text, ...opts };
  emit();
  timer = setTimeout(dismissToast, opts.action ? 4200 : 2400);
}

export function dismissToast() {
  clearTimeout(timer);
  if (!current) return;
  current = null;
  emit();
}

const subscribe = (f: () => void) => {
  subs.add(f);
  return () => {
    subs.delete(f);
  };
};

export const useToast = () => useSyncExternalStore(subscribe, () => current, () => null);

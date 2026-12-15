import { useSyncExternalStore } from 'react';

import type { Lang } from './i18n';

/**
 * Opening hours as stored on a listing: seven days Monday to Sunday separated by "|",
 * each a comma-separated list of "start-end" minutes after midnight ("" = closed).
 * A range that runs past midnight ends after 1440, e.g. "480-1560" is 8 AM to 2 AM.
 */
type Range = [number, number];

function parse(schedule: string): Range[][] | null {
  const days = schedule.split('|');
  if (days.length !== 7) return null;
  return days.map((d) => (d ? d.split(',').map((r) => r.split('-').map(Number) as Range) : []));
}

export type OpenStatus =
  | { open: true; allDay: boolean; closes: number }
  | { open: false; opens?: number; tomorrow?: boolean };

/** Whether the business is open at `now`, in UAE time (UTC+4, no daylight saving). */
export function openStatus(schedule: string | undefined, now: number): OpenStatus | null {
  if (!schedule) return null;
  const week = parse(schedule);
  if (!week) return null;
  const uae = new Date(now + 4 * 3_600_000);
  const day = (uae.getUTCDay() + 6) % 7;
  const min = uae.getUTCHours() * 60 + uae.getUTCMinutes();
  const today = week[day];
  const yesterday = week[(day + 6) % 7];
  const tomorrow = week[(day + 1) % 7];
  for (const [s, e] of today) if (min >= s && min < e) return { open: true, allDay: e - s >= 1440, closes: e % 1440 };
  for (const [s, e] of yesterday) if (e > 1440 && min + 1440 >= s && min + 1440 < e) return { open: true, allDay: false, closes: e - 1440 };
  const later = today.map(([s]) => s).filter((s) => s > min).sort((a, b) => a - b)[0];
  if (later != null) return { open: false, opens: later };
  const next = tomorrow.map(([s]) => s).sort((a, b) => a - b)[0];
  return next != null ? { open: false, opens: next, tomorrow: true } : { open: false };
}

/** 690 → "11:30 AM" / "11:30 ص". */
export function clock(min: number, lang: Lang) {
  const h = Math.floor(min / 60) % 24;
  const m = min % 60;
  const h12 = h % 12 === 0 ? 12 : h % 12;
  const suffix = lang === 'ar' ? (h < 12 ? 'ص' : 'م') : h < 12 ? 'AM' : 'PM';
  return `${h12}${m ? `:${String(m).padStart(2, '0')}` : ''} ${suffix}`;
}

// A shared minute clock, so open/closed labels change while the app stays open.
let now = 0;
let timer: ReturnType<typeof setInterval> | undefined;
const subs = new Set<() => void>();
function subscribe(f: () => void) {
  subs.add(f);
  if (!timer) {
    now = Date.now();
    timer = setInterval(() => {
      now = Date.now();
      subs.forEach((s) => s());
    }, 30_000);
  }
  return () => {
    subs.delete(f);
    if (!subs.size && timer) {
      clearInterval(timer);
      timer = undefined;
    }
  };
}

/** The current time, or null while rendering on the server (so the HTML never depends on the clock). */
export function useNow(): number | null {
  const t = useSyncExternalStore(subscribe, () => now, () => 0);
  return t || null;
}

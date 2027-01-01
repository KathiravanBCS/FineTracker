/** Today's date on this device as YYYY-MM-DD (local time, not UTC). */
export function todayKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** The last `days` dates ending today, oldest first. */
export function lastDays(days: number): string[] {
  const result: string[] = [];
  const now = new Date();

  for (let i = days - 1; i >= 0; i--) {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
    result.push(todayKey(date));
  }

  return result;
}

export function monthKey(date = new Date()): string {
  return todayKey(date).slice(0, 7);
}

export function shortDay(key: string): string {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { weekday: 'narrow' });
}

export function formatDay(key: string): string {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
  });
}

export function addDays(key: string, days: number): string {
  const [y, m, d] = key.split('-').map(Number);
  return todayKey(new Date(y, m - 1, d + days));
}

/** Whole days from today to `key` (negative when it is in the past). */
export function daysFrom(key: string, today = todayKey()): number {
  const [y, m, d] = key.split('-').map(Number);
  const [ty, tm, td] = today.split('-').map(Number);
  return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(ty, tm - 1, td)) / 86_400_000);
}

/** "today", "tomorrow", "in 4 days", "2 days ago". */
export function relativeDay(key: string, today = todayKey()): string {
  const diff = daysFrom(key, today);
  if (diff === 0) return 'today';
  if (diff === 1) return 'tomorrow';
  if (diff === -1) return 'yesterday';
  return diff > 0 ? `in ${diff} days` : `${-diff} days ago`;
}

export function formatMonth(key: string): string {
  const [y, m] = key.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
}

export function formatLongDay(key: string): string {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' });
}

/** Monday-first week containing `key`, as 7 date keys. */
export function weekOf(key: string): string[] {
  const [y, m, d] = key.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  const offset = (date.getDay() + 6) % 7;
  return Array.from({ length: 7 }, (_, i) => todayKey(new Date(y, m - 1, d - offset + i)));
}

/** Days left in the month of `key`, counting that day. */
export function daysLeftInMonth(key = todayKey()): number {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m, 0).getDate() - d + 1;
}

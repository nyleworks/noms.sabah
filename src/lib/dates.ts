// All shop logic runs on Kota Kinabalu time (Asia/Kuching), whatever the visitor's own time zone.
export const TZ = 'Asia/Kuching';
export const WEEKDAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'] as const;
export type Weekday = (typeof WEEKDAYS)[number];

const partsFmt = new Intl.DateTimeFormat('en-GB', {
  timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});

/** Today's date ("YYYY-MM-DD") and minutes since midnight in KK. */
export function kkNow(now: Date = new Date()): { date: string; minutes: number } {
  const p = Object.fromEntries(partsFmt.formatToParts(now).map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, minutes: Number(p.hour) * 60 + Number(p.minute) };
}

const toUTC = (date: string) => {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
};

export function addDays(date: string, n: number): string {
  const t = toUTC(date);
  t.setUTCDate(t.getUTCDate() + n);
  return t.toISOString().slice(0, 10);
}

export const weekdayOf = (date: string): Weekday => WEEKDAYS[toUTC(date).getUTCDay()];

/** Whole days from a to b (both "YYYY-MM-DD"). */
export const daysBetween = (a: string, b: string) => Math.round((toUTC(b).getTime() - toUTC(a).getTime()) / 86400000);

const longFmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
const shortFmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', day: 'numeric', month: 'short' });

/** "2026-12-20" → "Sun 20 Dec 2026" */
export const formatDateLong = (date: string) => longFmt.format(toUTC(date)).replace(',', '');
/** "2027-02-12" → "12 Feb" */
export const formatDateShort = (date: string) => shortFmt.format(toUTC(date));

export const toMinutes = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

/** 900 → "3:00 PM" (used in order messages). */
export function formatTime(minutes: number): string {
  const m = ((minutes % 1440) + 1440) % 1440;
  const h = Math.floor(m / 60);
  return `${h % 12 || 12}:${String(m % 60).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
}

/** 1320 → "10pm", 630 → "10:30am" (used in status pills). */
export function formatTimeShort(minutes: number): string {
  const m = ((minutes % 1440) + 1440) % 1440;
  const h = Math.floor(m / 60);
  const mm = m % 60;
  return `${h % 12 || 12}${mm ? ':' + String(mm).padStart(2, '0') : ''}${h < 12 ? 'am' : 'pm'}`;
}

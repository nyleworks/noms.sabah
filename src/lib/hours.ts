import { addDays, formatDateShort, formatTimeShort, kkNow, toMinutes, weekdayOf, type Weekday } from './dates';

export interface Outlet {
  id: string;
  name: string;
  hours: Record<Weekday, string[][]>;
  specialHours?: Record<string, string[][]>;
}

export type OpenState = 'open' | 'closing-soon' | 'closed';
export interface Status { state: OpenState; label: string }

const CLOSING_SOON_MIN = 60;

/** Opening ranges for a KK date, in minutes from that day's midnight. Overnight ranges end past 1440. */
export function rangesFor(outlet: Outlet, date: string): [number, number][] {
  const raw = outlet.specialHours?.[date] ?? outlet.hours[weekdayOf(date)] ?? [];
  return raw.map(([open, close]) => {
    const s = toMinutes(open);
    let e = toMinutes(close);
    if (e <= s) e += 1440; // closes after midnight
    return [s, e];
  });
}

export const isOpenOn = (outlet: Outlet, date: string) => rangesFor(outlet, date).length > 0;

function nextOpening(outlet: Outlet, date: string, minutes: number): string {
  const later = rangesFor(outlet, date).filter(([s]) => s > minutes).sort((a, b) => a[0] - b[0]);
  if (later.length) return `opens ${formatTimeShort(later[0][0])}`;
  for (let i = 1; i <= 14; i++) {
    const d = addDays(date, i);
    const r = rangesFor(outlet, d).sort((a, b) => a[0] - b[0]);
    if (!r.length) continue;
    const when = i === 1 ? 'tomorrow' : i < 7 ? weekdayOf(d).replace(/^./, (c) => c.toUpperCase()) : formatDateShort(d);
    return `opens ${formatTimeShort(r[0][0])} ${when}`;
  }
  return 'temporarily closed';
}

/** Live status in KK time: "Open now · closes 10pm", "Closing soon · closes 10pm", "Closed · opens 10am tomorrow". */
export function outletStatus(outlet: Outlet, now: Date = new Date()): Status {
  const { date, minutes } = kkNow(now);
  // Today's ranges, plus yesterday's overnight ranges spilling into today.
  const ranges = [
    ...rangesFor(outlet, date),
    ...rangesFor(outlet, addDays(date, -1)).filter(([, e]) => e > 1440).map(([s, e]) => [s - 1440, e - 1440] as [number, number]),
  ];
  const current = ranges.find(([s, e]) => minutes >= s && minutes < e);
  if (current) {
    const close = formatTimeShort(current[1]);
    return current[1] - minutes <= CLOSING_SOON_MIN
      ? { state: 'closing-soon', label: `Closing soon · closes ${close}` }
      : { state: 'open', label: `Open now · closes ${close}` };
  }
  return { state: 'closed', label: `Closed · ${nextOpening(outlet, date, minutes)}` };
}

/** Pickup dates: tomorrow onward (KK time), skipping days the outlet is closed. */
export function pickupDates(outlet: Outlet, now: Date = new Date(), days = 30): string[] {
  const today = kkNow(now).date;
  const out: string[] = [];
  for (let i = 1; i <= days; i++) {
    const d = addDays(today, i);
    if (isOpenOn(outlet, d)) out.push(d);
  }
  return out;
}

/** 30-minute pickup slots within opening hours, last slot 30 minutes before closing (same day only). */
export function pickupSlots(outlet: Outlet, date: string): number[] {
  const slots = new Set<number>();
  for (const [s, e] of rangesFor(outlet, date)) {
    const start = Math.ceil(s / 30) * 30;
    for (let m = start; m <= Math.min(e, 1440) - 30; m += 30) slots.add(m);
  }
  return [...slots].sort((a, b) => a - b);
}

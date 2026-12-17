import { kkNow } from './dates';

export interface Dated { startDate: string; endDate: string }

/** Splits events into now / upcoming (soonest first) / past (latest first) using today's KK date. */
export function bucketEvents<T extends Dated>(events: T[], now: Date = new Date()) {
  const today = kkNow(now).date;
  return {
    now: events.filter((e) => e.startDate <= today && e.endDate >= today).sort((a, b) => a.endDate.localeCompare(b.endDate)),
    upcoming: events.filter((e) => e.startDate > today).sort((a, b) => a.startDate.localeCompare(b.startDate)),
    past: events.filter((e) => e.endDate < today).sort((a, b) => b.endDate.localeCompare(a.endDate)),
  };
}

export interface Drop { availableFrom: string; availableTo: string }
/** The drop on sale now, or else the next one coming. */
export function featuredDrop<T extends Drop>(drops: T[], now: Date = new Date()): { drop: T; live: boolean } | null {
  const today = kkNow(now).date;
  const live = drops.filter((d) => d.availableFrom <= today && d.availableTo >= today).sort((a, b) => a.availableTo.localeCompare(b.availableTo));
  if (live.length) return { drop: live[0], live: true };
  const next = drops.filter((d) => d.availableFrom > today).sort((a, b) => a.availableFrom.localeCompare(b.availableFrom));
  return next.length ? { drop: next[0], live: false } : null;
}

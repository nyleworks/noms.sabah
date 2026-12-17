import { describe, expect, it } from 'vitest';
import { outletStatus, pickupDates, pickupSlots, type Outlet } from '../../src/lib/hours';
import { formatDateLong, kkNow } from '../../src/lib/dates';

// KK is UTC+8 all year. kk('2026-12-16T21:30') = that wall-clock time in Kota Kinabalu.
const kk = (local: string) => new Date(`${local}:00+08:00`);
const daily = (open: string, close: string) =>
  Object.fromEntries(['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'].map((d) => [d, [[open, close]]])) as Outlet['hours'];
const outlet: Outlet = { id: 'x', name: 'X', hours: daily('10:00', '22:00') };

describe('time zone', () => {
  it('test machine is not in KK time', () => {
    expect(new Date().getTimezoneOffset()).not.toBe(-480);
  });
  it('kkNow reads Asia/Kuching wall time', () => {
    // 23:30 UTC on the 16th is 07:30 on the 17th in KK.
    expect(kkNow(new Date('2026-12-16T23:30:00Z'))).toEqual({ date: '2026-12-17', minutes: 450 });
  });
  it('formats long dates', () => {
    expect(formatDateLong('2026-12-20')).toBe('Sun 20 Dec 2026');
  });
});

describe('outletStatus', () => {
  it('open', () => {
    expect(outletStatus(outlet, kk('2026-12-16T12:00'))).toEqual({ state: 'open', label: 'Open now · closes 10pm' });
  });
  it('closing soon within 60 minutes', () => {
    expect(outletStatus(outlet, kk('2026-12-16T21:00')).state).toBe('closing-soon');
    expect(outletStatus(outlet, kk('2026-12-16T21:30')).label).toBe('Closing soon · closes 10pm');
    expect(outletStatus(outlet, kk('2026-12-16T20:59')).state).toBe('open');
  });
  it('closed before opening and after closing', () => {
    expect(outletStatus(outlet, kk('2026-12-16T08:00')).label).toBe('Closed · opens 10am');
    expect(outletStatus(outlet, kk('2026-12-16T22:00')).label).toBe('Closed · opens 10am tomorrow');
  });
  it('skips closed days and names the weekday', () => {
    const o: Outlet = { ...outlet, hours: { ...daily('10:00', '22:00'), thu: [], fri: [] } };
    // Wed 16 Dec 2026, after closing → next open is Saturday
    expect(outletStatus(o, kk('2026-12-16T23:00')).label).toBe('Closed · opens 10am Sat');
  });
  it('multiple ranges in a day', () => {
    const o: Outlet = { ...outlet, hours: daily('10:00', '14:00') };
    o.hours.wed = [['10:00', '14:00'], ['17:00', '22:00']];
    expect(outletStatus(o, kk('2026-12-16T15:00')).label).toBe('Closed · opens 5pm');
    expect(outletStatus(o, kk('2026-12-16T18:00')).label).toBe('Open now · closes 10pm');
  });
  it('overnight ranges spill into the next morning', () => {
    const o: Outlet = { ...outlet, hours: daily('18:00', '02:00') };
    expect(outletStatus(o, kk('2026-12-16T23:00')).label).toBe('Open now · closes 2am');
    expect(outletStatus(o, kk('2026-12-17T01:30')).state).toBe('closing-soon');
    expect(outletStatus(o, kk('2026-12-17T03:00')).label).toBe('Closed · opens 6pm');
  });
  it('special hours override the weekday', () => {
    const o: Outlet = { ...outlet, specialHours: { '2026-12-25': [['12:00', '20:00']], '2026-12-17': [] } };
    expect(outletStatus(o, kk('2026-12-25T11:00')).label).toBe('Closed · opens 12pm');
    expect(outletStatus(o, kk('2026-12-25T19:30')).label).toBe('Closing soon · closes 8pm');
    expect(outletStatus(o, kk('2026-12-17T12:00')).label).toBe('Closed · opens 10am tomorrow');
  });
  it('uses KK time even when UTC is on a different day', () => {
    // 02:00 UTC on the 16th = 10:00 KK
    expect(outletStatus(outlet, new Date('2026-12-16T02:00:00Z')).state).toBe('open');
    // 15:00 UTC = 23:00 KK
    expect(outletStatus(outlet, new Date('2026-12-16T15:00:00Z')).state).toBe('closed');
  });
});

describe('pickup dates and slots', () => {
  it('earliest pickup is tomorrow in KK time', () => {
    expect(pickupDates(outlet, kk('2026-12-16T23:59'), 3)).toEqual(['2026-12-17', '2026-12-18', '2026-12-19']);
    // 16:30 UTC on the 16th is already the 17th in KK → earliest is the 18th
    expect(pickupDates(outlet, new Date('2026-12-16T16:30:00Z'), 1)).toEqual(['2026-12-18']);
  });
  it('blocks days the outlet is closed', () => {
    const o: Outlet = { ...outlet, hours: { ...daily('10:00', '22:00'), fri: [] }, specialHours: { '2026-12-25': [] } };
    const dates = pickupDates(o, kk('2026-12-16T12:00'), 10);
    expect(dates).not.toContain('2026-12-18'); // Friday
    expect(dates).not.toContain('2026-12-25'); // special closure
    expect(dates).toContain('2026-12-19');
  });
  it('30-minute slots within hours, last slot 30 minutes before close', () => {
    const slots = pickupSlots(outlet, '2026-12-17');
    expect(slots[0]).toBe(600);
    expect(slots.at(-1)).toBe(21 * 60 + 30);
    expect(slots).toHaveLength(24);
    expect(pickupSlots({ ...outlet, specialHours: { '2026-12-25': [['12:00', '13:00']] } }, '2026-12-25')).toEqual([720, 750]);
  });
});

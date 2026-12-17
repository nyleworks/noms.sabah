import { describe, formatRM, lineTotalSen, subtotalSen, type CartItem } from './pricing';
import { formatDateLong, formatTime } from './dates';

export const LIMITS = { name: 60, notes: 300, eventNotes: 500, quantity: 80, budget: 9 } as const;

// Control chars, zero-width and bidi-override characters can hide or reorder text in the message.
const unsafe = (n: number) =>
  n < 0x20 || (n >= 0x7f && n <= 0x9f) || (n >= 0x200b && n <= 0x200f) || (n >= 0x2028 && n <= 0x202e) || (n >= 0x2060 && n <= 0x2069) || n === 0xfeff;

/** Strips control/invisible characters, collapses whitespace and caps length (by code point). */
export function clean(value: unknown, max: number): string {
  const s = Array.from(String(value ?? ''), (c) => (unsafe(c.codePointAt(0)!) ? ' ' : c)).join('').replace(/\s+/g, ' ').trim();
  return Array.from(s).slice(0, max).join('').trim();
}

export function waLink(number: string, text: string): string {
  return `https://wa.me/${number.replace(/\D/g, '')}?text=${encodeURIComponent(text)}`;
}

export interface PickupOrder {
  name: string;
  outlet: string;
  date: string; // YYYY-MM-DD
  time: number; // minutes from midnight
  notes?: string;
  items: CartItem[];
}

export function buildPickupMessage(o: PickupOrder): string {
  const lines = [
    '🍪 NOMS PICKUP ORDER',
    `Name: ${clean(o.name, LIMITS.name)}`,
    `Outlet: ${clean(o.outlet, 40)}`,
    `Pickup: ${formatDateLong(o.date)}, ${formatTime(o.time)}`,
    '',
  ];
  for (const item of o.items) {
    const d = describe(item);
    lines.push(`${item.qty}x ${d.title} — ${formatRM(lineTotalSen(item))}`);
    for (const l of d.lines) lines.push(`   • ${l}`);
  }
  lines.push('', `Subtotal: ${formatRM(subtotalSen(o.items))}`);
  const notes = clean(o.notes, LIMITS.notes);
  if (notes) lines.push(`Notes: ${notes}`);
  lines.push('', '(Sent from noms website — prices subject to confirmation)');
  return lines.join('\n');
}

export interface EventEnquiry {
  eventType: string;
  eventDate: string; // YYYY-MM-DD
  quantity?: string;
  flavours?: string[];
  packaging?: string;
  outlet: string;
  budget?: string;
  notes?: string;
  name: string;
}

export function buildEventMessage(e: EventEnquiry): string {
  const budget = clean(e.budget, LIMITS.budget).replace(/[^\d.]/g, '');
  const rows: [string, string][] = [
    ['Event type', clean(e.eventType, 30)],
    ['Event date', e.eventDate ? formatDateLong(e.eventDate) : ''],
    ['Quantity / guests', clean(e.quantity, LIMITS.quantity)],
    ['Flavours', (e.flavours ?? []).map((f) => clean(f, 60)).filter(Boolean).join(', ')],
    ['Packaging', clean(e.packaging, 30)],
    ['Pickup outlet', clean(e.outlet, 40)],
    ['Budget', budget ? `RM${budget}` : ''],
    ['Notes', clean(e.notes, LIMITS.eventNotes)],
    ['Name', clean(e.name, LIMITS.name)],
  ];
  return ['🍪 NOMS EVENT ENQUIRY', ...rows.filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`), '', '(Sent from noms website)'].join('\n');
}

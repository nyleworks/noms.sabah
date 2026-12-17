import { describe, expect, it } from 'vitest';
import { buildEventMessage, buildPickupMessage, clean, LIMITS, waLink } from '../../src/lib/whatsapp';

describe('clean', () => {
  it('strips control, zero-width and bidi characters and collapses whitespace', () => {
    const evil = `  Ai${String.fromCharCode(0)}na${String.fromCharCode(0x202e)} \n\t Rahman${String.fromCharCode(0x200b)} `;
    expect(clean(evil, 60)).toBe('Ai na Rahman');
  });
  it('caps length by code point without splitting emoji', () => {
    expect(clean('🍪🍪🍪', 2)).toBe('🍪🍪');
    expect(clean('x'.repeat(500), LIMITS.notes)).toHaveLength(300);
  });
  it('handles null/undefined', () => {
    expect(clean(undefined, 10)).toBe('');
  });
});

describe('waLink', () => {
  it('keeps digits only in the number and encodes the text', () => {
    const url = waLink('+60 12-345 6789', 'Hi & bye?\n#1');
    expect(url).toBe('https://wa.me/60123456789?text=Hi%20%26%20bye%3F%0A%231');
    expect(decodeURIComponent(new URL(url).searchParams.get('text')!)).toBe('Hi & bye?\n#1');
  });
});

describe('buildPickupMessage', () => {
  it('matches the agreed format', () => {
    const msg = buildPickupMessage({
      name: 'Aina',
      outlet: 'Karamunsing',
      date: '2026-12-18',
      time: 15 * 60,
      notes: 'Please write "Happy Birthday" on the box',
      items: [
        { kind: 'box', size: 4, flavours: ['pistachio-dubai-kunafa', 'red-velvet-cream-cheese', 'classic-og', 'matcha'], qty: 1 },
        { kind: 'combo', flavours: ['biscoffee', 'raspberry-cheesecake'], bottle: 'bottle-sea-salt-choco-crunch', qty: 1 },
      ],
    });
    expect(msg).toBe(`🍪 NOMS PICKUP ORDER
Name: Aina
Outlet: Karamunsing
Pickup: Fri 18 Dec 2026, 3:00 PM

1x Build-a-Box (4 pcs) — RM32.00
   • Pistachio Dubai Kunafa ★
   • Red Velvet Cream Cheese
   • Classic OG / Brown Butter Choc Chip
   • Matcha
1x Combo Set — RM25.00
   • Biscoffee, Raspberry Cheesecake + Sea Salt Choco Crunch (bottle)

Subtotal: RM57.00
Notes: Please write "Happy Birthday" on the box

(Sent from noms website — prices subject to confirmation)`);
  });
  it('omits empty notes and sanitises the name', () => {
    const msg = buildPickupMessage({ name: 'A\nB', outlet: 'ITCC', date: '2026-12-18', time: 600, items: [{ kind: 'single', productId: 'matcha', qty: 2 }] });
    expect(msg).toContain('Name: A B');
    expect(msg).toContain('2x Matcha — RM16.00');
    expect(msg).not.toContain('Notes:');
  });
});

describe('buildEventMessage', () => {
  it('lists every filled field on its own line', () => {
    const msg = buildEventMessage({
      eventType: 'Wedding', eventDate: '2027-01-09', quantity: '~100 cookies', flavours: ['Matcha', 'Surprise me'],
      packaging: 'Gift box', outlet: 'City Mall', budget: 'RM 500', notes: 'Sage green ribbons', name: 'Mei',
    });
    expect(msg).toBe(`🍪 NOMS EVENT ENQUIRY
Event type: Wedding
Event date: Sat 9 Jan 2027
Quantity / guests: ~100 cookies
Flavours: Matcha, Surprise me
Packaging: Gift box
Pickup outlet: City Mall
Budget: RM500
Notes: Sage green ribbons
Name: Mei

(Sent from noms website)`);
  });
  it('skips empty optional fields and caps notes', () => {
    const msg = buildEventMessage({ eventType: 'Other', eventDate: '2027-01-09', outlet: 'ITCC', name: 'Z', notes: 'n'.repeat(900) });
    expect(msg).not.toContain('Budget');
    expect(msg).not.toContain('Flavours');
    expect(msg.match(/Notes: (n+)/)![1]).toHaveLength(500);
  });
});

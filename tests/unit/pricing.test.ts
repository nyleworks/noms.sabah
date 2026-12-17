import { describe, expect, it } from 'vitest';
import { formatRM, parseItem, singlePriceSen, subtotalSen, unitPriceSen, type CartItem } from '../../src/lib/pricing';

const STD = 'classic-og';
const STD2 = 'matcha';
const SPEC = 'pistachio-dubai-kunafa';
const SPEC2 = 'triple-chocolate-smores';
const BOTTLE = 'bottle-sea-salt-choco-crunch';
const BOTTLE2 = 'bottle-blackout-cocoa-crunch';

describe('formatRM', () => {
  it('formats integer sen exactly', () => {
    expect(formatRM(3000)).toBe('RM30.00');
    expect(formatRM(5)).toBe('RM0.05');
    expect(formatRM(1999)).toBe('RM19.99');
    expect(formatRM(0)).toBe('RM0.00');
  });
  it('has no floating-point drift when summing', () => {
    const items: CartItem[] = Array.from({ length: 10 }, () => ({ kind: 'single', productId: STD, qty: 3 }));
    expect(formatRM(subtotalSen(items))).toBe('RM240.00');
  });
});

describe('single cookies', () => {
  it('standard RM8, specialty RM10', () => {
    expect(singlePriceSen(STD)).toBe(800);
    expect(singlePriceSen(SPEC)).toBe(1000);
  });
  it('a single bottle has no price', () => {
    expect(singlePriceSen(BOTTLE)).toBeNull();
    expect(unitPriceSen({ kind: 'single', productId: BOTTLE, qty: 1 })).toBeNull();
  });
});

describe('boxes', () => {
  const box = (flavours: string[]): CartItem => ({ kind: 'box', size: flavours.length, flavours, qty: 1 });
  it('2 pcs: RM16, +RM2 per specialty', () => {
    expect(unitPriceSen(box([STD, STD2]))).toBe(1600);
    expect(unitPriceSen(box([SPEC, STD]))).toBe(1800);
    expect(unitPriceSen(box([SPEC, SPEC2]))).toBe(2000);
  });
  it('4 pcs: RM30, +RM2 per specialty, repeats allowed', () => {
    expect(unitPriceSen(box([STD, STD, STD, STD]))).toBe(3000);
    expect(unitPriceSen(box([SPEC, STD, STD2, STD]))).toBe(3200);
    expect(unitPriceSen(box([SPEC, SPEC, SPEC2, SPEC2]))).toBe(3800);
  });
  it('rejects wrong sizes, unknown flavours and bottles in boxes', () => {
    expect(unitPriceSen({ kind: 'box', size: 4, flavours: [STD, STD], qty: 1 })).toBeNull();
    expect(unitPriceSen({ kind: 'box', size: 3, flavours: [STD, STD, STD], qty: 1 })).toBeNull();
    expect(unitPriceSen(box([STD, 'nope']))).toBeNull();
    expect(unitPriceSen(box([STD, BOTTLE]))).toBeNull();
  });
  it('multiplies by quantity', () => {
    expect(subtotalSen([{ kind: 'box', size: 4, flavours: [SPEC, STD, STD, STD], qty: 3 }])).toBe(9600);
  });
});

describe('combo and bottle set', () => {
  it('combo RM25 + specialty surcharges', () => {
    expect(unitPriceSen({ kind: 'combo', flavours: [STD, STD2], bottle: BOTTLE, qty: 1 })).toBe(2500);
    expect(unitPriceSen({ kind: 'combo', flavours: [SPEC, STD], bottle: BOTTLE, qty: 1 })).toBe(2700);
    expect(unitPriceSen({ kind: 'combo', flavours: [SPEC, SPEC2], bottle: BOTTLE, qty: 1 })).toBe(2900);
  });
  it('combo needs exactly 2 cookies and a bottle', () => {
    expect(unitPriceSen({ kind: 'combo', flavours: [STD], bottle: BOTTLE, qty: 1 })).toBeNull();
    expect(unitPriceSen({ kind: 'combo', flavours: [STD, STD2], bottle: STD, qty: 1 })).toBeNull();
  });
  it('bottle set RM24, repeats allowed', () => {
    expect(unitPriceSen({ kind: 'bottleSet', bottles: [BOTTLE, BOTTLE2], qty: 1 })).toBe(2400);
    expect(unitPriceSen({ kind: 'bottleSet', bottles: [BOTTLE, BOTTLE], qty: 1 })).toBe(2400);
    expect(unitPriceSen({ kind: 'bottleSet', bottles: [BOTTLE], qty: 1 })).toBeNull();
    expect(unitPriceSen({ kind: 'bottleSet', bottles: [BOTTLE, STD], qty: 1 })).toBeNull();
  });
  it('mixed cart subtotal', () => {
    const items: CartItem[] = [
      { kind: 'box', size: 4, flavours: [SPEC, 'red-velvet-cream-cheese', STD, STD2], qty: 1 },
      { kind: 'combo', flavours: ['biscoffee', 'raspberry-cheesecake'], bottle: BOTTLE, qty: 1 },
    ];
    expect(formatRM(subtotalSen(items))).toBe('RM57.00');
  });
});

describe('seasonal items and parsing stored carts', () => {
  it('seasonal price comes from data, not from storage', () => {
    expect(unitPriceSen({ kind: 'custom', id: 'cny-prosperity-box', qty: 1 })).toBe(5200);
    expect(parseItem({ kind: 'custom', id: 'cny-prosperity-box', qty: 1, priceSen: 1 })).toEqual({ kind: 'custom', id: 'cny-prosperity-box', qty: 1 });
    expect(parseItem({ kind: 'custom', id: 'made-up', qty: 1 })).toBeNull();
  });
  it('rejects junk', () => {
    expect(parseItem(null)).toBeNull();
    expect(parseItem({ kind: 'single', productId: STD, qty: 0 })).toBeNull();
    expect(parseItem({ kind: 'single', productId: STD, qty: 1000 })).toBeNull();
    expect(parseItem({ kind: 'single', productId: STD, qty: 1.5 })).toBeNull();
    expect(parseItem({ kind: 'box', size: 2, flavours: [STD, 3], qty: 1 })).toBeNull();
    expect(parseItem({ kind: 'single', productId: STD, qty: 2 })).toEqual({ kind: 'single', productId: STD, qty: 2 });
  });
});

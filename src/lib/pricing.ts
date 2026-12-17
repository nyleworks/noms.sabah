import pricing from '../data/pricing.json' with { type: 'json' };
import products from '../data/products.json' with { type: 'json' };
import seasonal from '../data/seasonal.json' with { type: 'json' };

/** Fixed-price seasonal items, looked up by id so stored prices are never trusted. */
export const seasonalItems = new Map(seasonal.drops.flatMap((d) => d.products.map((p) => [p.id, { ...p, dropId: d.id }] as const)));

export type Product = (typeof products)[number];
export const productsById = new Map<string, Product>(products.map((p) => [p.id, p]));
export const softCookies = products.filter((p) => p.type === 'soft');
export const bottles = products.filter((p) => p.type === 'crunchy-bottle');
export { pricing };

export type CartItem =
  | { kind: 'single'; productId: string; qty: number }
  | { kind: 'box'; size: number; flavours: string[]; qty: number }
  | { kind: 'combo'; flavours: string[]; bottle: string; qty: number }
  | { kind: 'bottleSet'; bottles: string[]; qty: number }
  | { kind: 'custom'; id: string; qty: number };

export const MAX_QTY = 99;

/** Integer sen → "RM30.00" without floating-point maths. */
export function formatRM(sen: number): string {
  const s = Math.round(sen);
  return `RM${Math.floor(s / 100)}.${String(s % 100).padStart(2, '0')}`;
}

const isSoft = (id: string) => productsById.get(id)?.type === 'soft';
const isBottle = (id: string) => productsById.get(id)?.type === 'crunchy-bottle';
export const isSpecialty = (id: string) => !!productsById.get(id)?.specialty;

export const specialtySurchargeSen = (ids: string[]) =>
  ids.filter(isSpecialty).length * pricing.specialtySurchargeSen;

export const singlePriceSen = (id: string): number | null => {
  // TODO: confirm single bottle price (pricing.singleBottleSen). Bottles are only sold in sets/combos.
  if (!isSoft(id)) return null;
  return pricing.single.standardSen + specialtySurchargeSen([id]);
};

export const boxPrice = (size: number) => pricing.boxes.find((b) => b.size === size);

/** Price of one unit of a cart item, or null when the item is invalid (unknown ids, wrong counts). */
export function unitPriceSen(item: CartItem): number | null {
  switch (item.kind) {
    case 'single':
      return singlePriceSen(item.productId);
    case 'box': {
      const box = boxPrice(item.size);
      if (!box || item.flavours.length !== box.size || !item.flavours.every(isSoft)) return null;
      return box.priceSen + specialtySurchargeSen(item.flavours);
    }
    case 'combo':
      if (item.flavours.length !== pricing.combo.cookies || !item.flavours.every(isSoft) || !isBottle(item.bottle)) return null;
      return pricing.combo.priceSen + specialtySurchargeSen(item.flavours);
    case 'bottleSet':
      if (item.bottles.length !== pricing.bottleSet.bottles || !item.bottles.every(isBottle)) return null;
      return pricing.bottleSet.priceSen;
    case 'custom':
      return seasonalItems.get(item.id)?.priceSen ?? null;
  }
}

export const lineTotalSen = (item: CartItem) => (unitPriceSen(item) ?? 0) * item.qty;
export const subtotalSen = (items: CartItem[]) => items.reduce((sum, i) => sum + lineTotalSen(i), 0);

const nameOf = (id: string) => {
  const p = productsById.get(id);
  return p ? p.name + (p.specialty ? ' ★' : '') : id;
};

/** Title line and sub-lines used by the cart drawer and the WhatsApp message. */
export function describe(item: CartItem): { title: string; lines: string[] } {
  switch (item.kind) {
    case 'single':
      return { title: nameOf(item.productId), lines: [] };
    case 'box':
      return { title: boxPrice(item.size)?.name ?? `Box (${item.size} pcs)`, lines: item.flavours.map(nameOf) };
    case 'combo':
      return { title: pricing.combo.name, lines: [`${item.flavours.map(nameOf).join(', ')} + ${nameOf(item.bottle)} (bottle)`] };
    case 'bottleSet':
      return { title: pricing.bottleSet.name, lines: item.bottles.map((b) => `${nameOf(b)} (bottle)`) };
    case 'custom':
      return { title: seasonalItems.get(item.id)?.name ?? item.id, lines: [] };
  }
}

/** Same contents → same line, so adding an identical box bumps the quantity. */
export const itemKey = (i: CartItem) => {
  switch (i.kind) {
    case 'single': return `s:${i.productId}`;
    case 'box': return `b${i.size}:${i.flavours.join(',')}`;
    case 'combo': return `c:${i.flavours.join(',')}+${i.bottle}`;
    case 'bottleSet': return `bs:${i.bottles.join(',')}`;
    case 'custom': return `x:${i.id}`;
  }
};

/** Rebuilds a cart item from untrusted data (localStorage); returns null if anything is off. */
export function parseItem(raw: unknown): CartItem | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const qty = Number(r.qty);
  if (!Number.isInteger(qty) || qty < 1 || qty > MAX_QTY) return null;
  const strs = (v: unknown) => (Array.isArray(v) && v.every((x) => typeof x === 'string') ? (v as string[]) : null);
  let item: CartItem | null = null;
  if (r.kind === 'single' && typeof r.productId === 'string') item = { kind: 'single', productId: r.productId, qty };
  else if (r.kind === 'box' && strs(r.flavours)) item = { kind: 'box', size: Number(r.size), flavours: strs(r.flavours)!, qty };
  else if (r.kind === 'combo' && strs(r.flavours) && typeof r.bottle === 'string') item = { kind: 'combo', flavours: strs(r.flavours)!, bottle: r.bottle, qty };
  else if (r.kind === 'bottleSet' && strs(r.bottles)) item = { kind: 'bottleSet', bottles: strs(r.bottles)!, qty };
  else if (r.kind === 'custom' && typeof r.id === 'string') item = { kind: 'custom', id: r.id, qty };
  return item && unitPriceSen(item) !== null ? item : null;
}

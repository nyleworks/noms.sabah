import { itemKey, MAX_QTY, parseItem, type CartItem } from './pricing';

// localStorage can throw (Safari private mode, blocked cookies, quota). Fall back to memory.
const memory = new Map<string, string>();
export const storage = {
  get(key: string): string | null {
    try { return localStorage.getItem(key); } catch { return memory.get(key) ?? null; }
  },
  set(key: string, value: string) {
    try { localStorage.setItem(key, value); } catch { memory.set(key, value); }
  },
  remove(key: string) {
    try { localStorage.removeItem(key); } catch { memory.delete(key); }
  },
};

const KEY = 'noms:cart:v1';
export const CART_EVENT = 'noms:cart-change';

export function loadCart(): CartItem[] {
  try {
    const raw = JSON.parse(storage.get(KEY) ?? '[]');
    return Array.isArray(raw) ? raw.map(parseItem).filter((i): i is CartItem => i !== null) : [];
  } catch {
    return [];
  }
}

function save(items: CartItem[]) {
  storage.set(KEY, JSON.stringify(items));
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(CART_EVENT, { detail: items }));
  return items;
}

/** Adds an item; an identical line just gets its quantity increased. */
export function addItem(item: CartItem): CartItem[] {
  const valid = parseItem(item);
  if (!valid) return loadCart();
  const items = loadCart();
  const existing = items.find((i) => itemKey(i) === itemKey(valid));
  if (existing) existing.qty = Math.min(MAX_QTY, existing.qty + valid.qty);
  else items.push(valid);
  return save(items);
}

export function setQty(index: number, qty: number): CartItem[] {
  const items = loadCart();
  if (!items[index]) return items;
  if (qty < 1) items.splice(index, 1);
  else items[index].qty = Math.min(MAX_QTY, Math.floor(qty));
  return save(items);
}

export const removeItem = (index: number) => setQty(index, 0);
export const clearCart = () => save([]);
export const countItems = (items: CartItem[]) => items.reduce((n, i) => n + i.qty, 0);

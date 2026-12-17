import outlets from '../data/outlets.json';
import site from '../data/site.json';
import { addItem, CART_EVENT, clearCart, countItems, loadCart, removeItem, setQty, storage } from '../lib/cart';
import { describe, formatRM, lineTotalSen, subtotalSen, type CartItem } from '../lib/pricing';
import { pickupDates, pickupSlots, type Outlet } from '../lib/hours';
import { formatDateLong, formatTime } from '../lib/dates';
import { buildPickupMessage, clean, LIMITS, waLink } from '../lib/whatsapp';
import { openDrawer } from './drawers';

const DRAFT_KEY = 'noms:pickup-draft';
const $ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) => root.querySelector<T>(sel);
const images: Record<string, string> = JSON.parse(document.getElementById('cart-images')?.textContent || '{}');

const imageFor = (i: CartItem) =>
  i.kind === 'single' ? images[i.productId]
  : i.kind === 'box' ? images[`box-${i.size}`] ?? images['box-4']
  : i.kind === 'combo' ? images.combo
  : i.kind === 'bottleSet' ? images['bottle-set']
  : images[`custom:${i.id}`] ?? images['box-4'];

function el<K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<HTMLElementTagNameMap[K]> = {}, ...children: (Node | string)[]) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

function renderCount(items: CartItem[]) {
  const n = countItems(items);
  document.querySelectorAll<HTMLElement>('[data-bag-count]').forEach((b) => {
    if (b.dataset.count !== String(n) && n > 0) {
      b.classList.remove('is-bumping');
      void b.offsetWidth;
      b.classList.add('is-bumping');
    }
    b.dataset.count = String(n);
    b.textContent = String(n);
  });
  document.querySelectorAll('[data-bag-button]').forEach((b) => b.setAttribute('aria-label', `Open bag, ${n} item${n === 1 ? '' : 's'}`));
  const t = $('[data-cart-count-text]');
  if (t) t.textContent = n ? `(${n})` : '';
}

function showView(view: 'empty' | 'filled' | 'sent') {
  document.querySelectorAll<HTMLElement>('[data-cart-view]').forEach((v) => (v.hidden = v.dataset.cartView !== view));
  $('[data-cart-foot]')!.hidden = view !== 'filled';
}

function renderItems(items: CartItem[]) {
  const list = $('[data-cart-items]')!;
  list.replaceChildren(
    ...items.map((item, index) => {
      const d = describe(item);
      const minus = el('button', { type: 'button', ariaLabel: `Decrease quantity of ${d.title}` });
      minus.innerHTML = '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14"/></svg>';
      minus.addEventListener('click', () => setQty(index, item.qty - 1));
      const plus = el('button', { type: 'button', ariaLabel: `Increase quantity of ${d.title}` });
      plus.innerHTML = '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
      plus.addEventListener('click', () => setQty(index, item.qty + 1));
      const remove = el('button', { type: 'button', className: 'remove-btn', textContent: 'Remove', ariaLabel: `Remove ${d.title}` });
      remove.addEventListener('click', () => removeItem(index));
      const details = d.lines.length ? el('ul', { className: 'cart-item__lines' }, ...d.lines.map((l) => el('li', { textContent: l }))) : '';
      const img = el('img', { src: imageFor(item) ?? '', alt: '', width: 64, height: 70, loading: 'lazy' });
      return el('li', { className: 'cart-item' },
        img,
        el('div', {},
          el('p', { className: 'cart-item__title', textContent: d.title }),
          details,
          el('div', { className: 'btn-row' },
            el('div', { className: 'stepper', role: 'group', ariaLabel: `Quantity of ${d.title}` }, minus, el('output', { textContent: String(item.qty), ariaLive: 'polite' }), plus),
            remove)),
        el('span', { className: 'cart-item__price', textContent: formatRM(lineTotalSen(item)) }));
    }),
  );
  $('[data-cart-subtotal]')!.textContent = formatRM(subtotalSen(items));
}

export function render(items = loadCart()) {
  renderCount(items);
  const sentVisible = !$('[data-cart-view="sent"]')!.hidden;
  if (sentVisible) return;
  if (items.length) renderItems(items);
  showView(items.length ? 'filled' : 'empty');
}

/* ---------- Pickup form ---------- */
const form = () => $<HTMLFormElement>('[data-cart-form]')!;
const field = (name: string) => form().elements.namedItem(name) as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
const outletById = (id: string) => (outlets as unknown as Outlet[]).find((o) => o.id === id);

function fillSelect(select: HTMLSelectElement, placeholder: string, options: [string, string][], keep?: string) {
  select.replaceChildren(el('option', { value: '', textContent: placeholder }), ...options.map(([v, t]) => el('option', { value: v, textContent: t })));
  select.disabled = options.length === 0;
  if (keep && options.some(([v]) => v === keep)) select.value = keep;
}

function updateDates(keepDate?: string, keepTime?: string) {
  const outlet = outletById(field('outlet').value);
  const dateSel = field('date') as HTMLSelectElement;
  fillSelect(dateSel, outlet ? 'Choose a date' : 'Choose an outlet first', outlet ? pickupDates(outlet).map((d) => [d, formatDateLong(d)]) : [], keepDate);
  updateTimes(keepTime);
}

function updateTimes(keepTime?: string) {
  const outlet = outletById(field('outlet').value);
  const date = field('date').value;
  const slots = outlet && date ? pickupSlots(outlet, date) : [];
  fillSelect(field('time') as HTMLSelectElement, date ? 'Choose a time' : 'Choose a date first', slots.map((m) => [String(m), formatTime(m)]), keepTime);
}

function saveDraft() {
  const f = form();
  const data = Object.fromEntries(['outlet', 'date', 'time', 'name', 'notes'].map((k) => [k, (f.elements.namedItem(k) as HTMLInputElement).value]));
  storage.set(DRAFT_KEY, JSON.stringify(data));
}

function restoreDraft() {
  try {
    const d = JSON.parse(storage.get(DRAFT_KEY) ?? '{}');
    if (typeof d !== 'object' || !d) return;
    if (outletById(d.outlet)) field('outlet').value = d.outlet;
    updateDates(String(d.date ?? ''), String(d.time ?? ''));
    field('name').value = clean(d.name, LIMITS.name);
    field('notes').value = String(d.notes ?? '').slice(0, LIMITS.notes);
  } catch { /* ignore a corrupt draft */ }
}

function setError(name: string, message: string) {
  const input = field(name);
  const wrap = input.closest<HTMLElement>('.field')!;
  const err = wrap.querySelector('.field__error')!;
  err.textContent = message;
  wrap.toggleAttribute('data-invalid', !!message);
  input.setAttribute('aria-invalid', String(!!message));
}

function validate(): boolean {
  const checks: [string, string][] = [
    ['outlet', field('outlet').value ? '' : 'Pick the outlet you’ll collect from.'],
    ['date', field('date').value ? '' : 'Choose a pickup date.'],
    ['time', field('time').value ? '' : 'Choose a pickup time.'],
    ['name', clean(field('name').value, LIMITS.name) ? '' : 'Tell us whose order this is.'],
  ];
  checks.forEach(([n, m]) => setError(n, m));
  const first = checks.find(([, m]) => m);
  if (first) field(first[0]).focus();
  return !first;
}

function updateCounter(t: HTMLTextAreaElement) {
  const c = document.querySelector<HTMLElement>(`[data-counter-for="${t.id}"]`);
  if (c) c.textContent = `${t.value.length} / ${c.dataset.max}`;
}

export function initCart() {
  const f = form();
  restoreDraft();
  updateCounter(field('notes') as HTMLTextAreaElement);
  f.addEventListener('change', (e) => {
    const name = (e.target as HTMLInputElement).name;
    if (name === 'outlet') updateDates();
    if (name === 'date') updateTimes();
    if (['outlet', 'date', 'time'].includes(name)) setError(name, '');
    saveDraft();
  });
  f.addEventListener('input', (e) => {
    const t = e.target as HTMLTextAreaElement;
    if (t.name === 'notes') updateCounter(t);
    if (t.name === 'name' && t.value.trim()) setError('name', '');
    saveDraft();
  });
  f.addEventListener('submit', (e) => {
    e.preventDefault();
    const items = loadCart();
    if (!items.length || !validate()) return;
    const outlet = outletById(field('outlet').value)!;
    const text = buildPickupMessage({
      name: field('name').value,
      outlet: outlet.name,
      date: field('date').value,
      time: Number(field('time').value),
      notes: field('notes').value,
      items,
    });
    const url = waLink(site.whatsappNumber, text);
    $<HTMLAnchorElement>('[data-cart-resend]')!.href = url;
    window.open(url, '_blank', 'noopener');
    showView('sent');
    $<HTMLElement>('[data-cart-view="sent"] h3')!.focus?.();
  });

  $('[data-cart-clear]')!.addEventListener('click', () => {
    showView('empty');
    clearCart();
  });
  $('[data-cart-back]')!.addEventListener('click', () => {
    showView('filled');
    render();
  });

  // Add-to-bag buttons anywhere on the page: data-add='{"kind":"single","productId":"matcha"}'
  document.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLElement>('[data-add]');
    if (btn) {
      try {
        const item = JSON.parse(btn.dataset.add!) as CartItem;
        const qtyInput = btn.dataset.qtyFrom ? document.querySelector<HTMLInputElement>(btn.dataset.qtyFrom) : null;
        item.qty = qtyInput ? Math.max(1, Math.min(99, Number(qtyInput.value) || 1)) : 1;
        addItem(item);
        openCart(btn);
      } catch { /* malformed button data */ }
      return;
    }
    const pick = (e.target as HTMLElement).closest<HTMLElement>('[data-pickup-outlet]');
    if (pick) {
      e.preventDefault();
      openCart(pick, pick.dataset.pickupOutlet);
    }
  });

  window.addEventListener(CART_EVENT, (e) => render((e as CustomEvent<CartItem[]>).detail));
  // Keep tabs in sync.
  window.addEventListener('storage', (e) => { if (e.key?.startsWith('noms:cart')) render(); });
  render();
}

export function openCart(opener?: HTMLElement | null, outletId?: string) {
  if (outletId && outletById(outletId)) {
    field('outlet').value = outletId;
    updateDates();
    saveDraft();
  }
  const sent = $('[data-cart-view="sent"]')!;
  if (!sent.hidden) { showView('filled'); }
  render();
  openDrawer('cart-drawer', opener);
}

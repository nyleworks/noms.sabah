import { addItem } from '../lib/cart';
import { boxPrice, formatRM, pricing, productsById, specialtySurchargeSen, softCookies, type CartItem } from '../lib/pricing';
import { openCart } from './cart-ui';

type Mode = 'box' | 'combo' | 'bottles';
const root = document.querySelector<HTMLElement>('[data-builder]');

if (root) {
  const q = <T extends HTMLElement = HTMLElement>(s: string) => root.querySelector<T>(s)!;
  const qa = <T extends HTMLElement = HTMLElement>(s: string) => [...root.querySelectorAll<T>(s)];
  const thumbs: Record<string, string> = JSON.parse(document.getElementById('builder-thumbs')?.textContent || '{}');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  const sizes = pricing.boxes.map((b) => b.size);
  const state = {
    mode: 'box' as Mode,
    size: sizes.at(-1)!,
    cookies: [] as (string | null)[],
    bottles: [] as (string | null)[],
  };
  let wasComplete = false;
  let dropIndex: { kind: 'cookie' | 'bottle'; i: number } | null = null;

  const cookieCount = () => (state.mode === 'box' ? state.size : state.mode === 'combo' ? pricing.combo.cookies : 0);
  const bottleCount = () => (state.mode === 'combo' ? pricing.combo.bottles : state.mode === 'bottles' ? pricing.bottleSet.bottles : 0);
  const resize = (arr: (string | null)[], n: number) => Array.from({ length: n }, (_, i) => arr[i] ?? null);
  const filled = (arr: (string | null)[]) => arr.filter(Boolean) as string[];
  const isComplete = () => state.cookies.every(Boolean) && state.bottles.every(Boolean) && state.cookies.length + state.bottles.length > 0;

  function totalSen() {
    const base = state.mode === 'box' ? boxPrice(state.size)!.priceSen : state.mode === 'combo' ? pricing.combo.priceSen : pricing.bottleSet.priceSen;
    return base + specialtySurchargeSen(filled(state.cookies));
  }

  function setMode(mode: Mode) {
    state.mode = mode;
    state.cookies = resize(state.cookies, cookieCount());
    state.bottles = resize(state.bottles, bottleCount());
    render();
  }

  function slotButton(kind: 'cookie' | 'bottle', id: string | null, i: number, total: number) {
    const li = document.createElement('li');
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `slot slot--${kind}`;
    b.dataset.slotKind = kind;
    b.dataset.slotIndex = String(i);
    const label = kind === 'cookie' ? `Cookie ${i + 1} of ${total}` : `Bottle ${i + 1} of ${total}`;
    if (id) {
      const p = productsById.get(id)!;
      b.classList.add('is-filled');
      b.setAttribute('aria-label', `${label}: ${p.name}${p.specialty ? ' (specialty)' : ''}. Remove`);
      const img = Object.assign(document.createElement('img'), { src: thumbs[id], alt: '', width: 80, height: 88 });
      const name = Object.assign(document.createElement('span'), { className: 'slot__name', textContent: p.name.split(' / ')[0] + (p.specialty ? ' ★' : '') });
      const x = Object.assign(document.createElement('span'), { className: 'slot__x', textContent: '×' });
      x.setAttribute('aria-hidden', 'true');
      b.append(img, name, x);
      if (dropIndex && dropIndex.kind === kind && dropIndex.i === i && !reduced.matches) b.classList.add('is-dropping');
    } else {
      b.setAttribute('aria-label', `${label}: empty. Choose a ${kind === 'cookie' ? 'cookie' : 'bottle'}`);
      const plus = Object.assign(document.createElement('span'), { className: 'slot__plus', textContent: '+' });
      plus.setAttribute('aria-hidden', 'true');
      const hint = Object.assign(document.createElement('span'), { className: 'slot__name', textContent: kind === 'cookie' ? 'Cookie' : 'Bottle' });
      b.append(plus, hint);
    }
    li.append(b);
    return li;
  }

  function render(announce?: string) {
    const focused = document.activeElement as HTMLElement | null;
    const focusKey = focused?.dataset.slotKind ? `${focused.dataset.slotKind}:${focused.dataset.slotIndex}` : null;

    qa('[data-mode]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === state.mode)));
    q('[data-size-picker]').hidden = state.mode !== 'box';
    qa('[data-size]').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.size) === state.size)));
    q('[data-picker="cookie"]').hidden = state.mode === 'bottles';
    q('[data-picker="bottle"]').hidden = state.mode === 'box';
    q('[data-surprise-bottles]').hidden = state.mode !== 'bottles';
    q('[data-bottle-heading]').textContent = state.mode === 'bottles' ? `Choose ${pricing.bottleSet.bottles} bottles` : 'Choose your crunchy bottle';
    q('[data-summary-title]').textContent = state.mode === 'box' ? `Your box of ${state.size}` : state.mode === 'combo' ? 'Your combo' : 'Your bottle set';
    q('[data-mode-note]').textContent =
      state.mode === 'box' ? `Pick ${state.size} soft cookies. Repeats welcome!`
      : state.mode === 'combo' ? `${pricing.combo.cookies} soft cookies + ${pricing.combo.bottles} mini crunchy bottle for ${formatRM(pricing.combo.priceSen)} (★ specialty +${formatRM(pricing.specialtySurchargeSen)} each).`
      : `Any ${pricing.bottleSet.bottles} mini crunchy bottles for ${formatRM(pricing.bottleSet.priceSen)}. Repeats welcome!`;

    const slots = q('[data-slots]');
    slots.replaceChildren(
      ...state.cookies.map((id, i) => slotButton('cookie', id, i, state.cookies.length)),
      ...state.bottles.map((id, i) => slotButton('bottle', id, i, state.bottles.length)),
    );
    if (focusKey) {
      const [k, i] = focusKey.split(':');
      slots.querySelector<HTMLElement>(`[data-slot-kind="${k}"][data-slot-index="${i}"]`)?.focus();
    }
    dropIndex = null;

    const n = filled(state.cookies).length + filled(state.bottles).length;
    const total = state.cookies.length + state.bottles.length;
    q('[data-status]').textContent = announce ?? `${n} of ${total} filled`;
    q('[data-total]').textContent = formatRM(totalSen());
    const complete = isComplete();
    q<HTMLButtonElement>('[data-add-box]').disabled = !complete;
    q('[data-add-hint]').hidden = complete;
    const banner = q('[data-complete]');
    banner.hidden = !complete;
    if (complete && !wasComplete) {
      banner.classList.remove('is-popping');
      void banner.offsetWidth;
      banner.classList.add('is-popping');
      if (!announce) q('[data-status]').textContent = `${n} of ${total} filled. Box complete!`;
    }
    wasComplete = complete;
  }

  function pick(kind: 'cookie' | 'bottle', id: string) {
    const p = productsById.get(id);
    if (!p || !p.available) return;
    const arr = kind === 'cookie' ? state.cookies : state.bottles;
    const i = arr.indexOf(null);
    if (i === -1) {
      render(arr.length ? `Your ${kind === 'cookie' ? 'box' : 'bottle slots'} are full — tap a slot to remove one first.` : undefined);
      return;
    }
    arr[i] = id;
    dropIndex = { kind, i };
    render(`${p.name} added. ${filled(state.cookies).length + filled(state.bottles).length} of ${state.cookies.length + state.bottles.length} filled`);
  }

  const randomFrom = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)];

  root.addEventListener('click', (e) => {
    const t = e.target as HTMLElement;
    const mode = t.closest<HTMLElement>('[data-mode]');
    if (mode) return setMode(mode.dataset.mode as Mode);
    const size = t.closest<HTMLElement>('[data-size]');
    if (size) {
      state.size = Number(size.dataset.size);
      return setMode('box');
    }
    const flavour = t.closest<HTMLElement>('[data-pick]');
    if (flavour) {
      if (flavour.getAttribute('aria-disabled') === 'true') return;
      flavour.classList.remove('is-picked');
      void flavour.offsetWidth;
      flavour.classList.add('is-picked');
      return pick(flavour.dataset.kind as 'cookie' | 'bottle', flavour.dataset.pick!);
    }
    const slot = t.closest<HTMLElement>('[data-slot-kind]');
    if (slot) {
      const arr = slot.dataset.slotKind === 'cookie' ? state.cookies : state.bottles;
      const i = Number(slot.dataset.slotIndex);
      if (arr[i]) {
        const name = productsById.get(arr[i]!)?.name;
        arr[i] = null;
        render(`${name} removed.`);
      } else {
        root.querySelector<HTMLElement>(`[data-picker="${slot.dataset.slotKind}"] [data-pick]:not([aria-disabled="true"])`)?.focus();
      }
      return;
    }
    if (t.closest('[data-surprise]')) {
      const standard = softCookies.filter((p) => p.available && !p.specialty).map((p) => p.id);
      state.cookies = state.cookies.map((c) => c ?? randomFrom(standard));
      return render('Surprise! We filled the empty slots for you.');
    }
    if (t.closest('[data-surprise-bottles]')) {
      const avail = [...productsById.values()].filter((p) => p.type === 'crunchy-bottle' && p.available).map((p) => p.id);
      state.bottles = state.bottles.map((b) => b ?? randomFrom(avail));
      return render('Surprise! We picked your bottles.');
    }
    if (t.closest('[data-clear]')) {
      state.cookies = resize([], cookieCount());
      state.bottles = resize([], bottleCount());
      return render('Cleared. Start picking!');
    }
    const add = t.closest<HTMLButtonElement>('[data-add-box]');
    if (add && isComplete()) {
      const cookies = filled(state.cookies);
      const bottles = filled(state.bottles);
      const item: CartItem =
        state.mode === 'box' ? { kind: 'box', size: state.size, flavours: cookies, qty: 1 }
        : state.mode === 'combo' ? { kind: 'combo', flavours: cookies, bottle: bottles[0], qty: 1 }
        : { kind: 'bottleSet', bottles, qty: 1 };
      addItem(item);
      openCart(add);
      state.cookies = resize([], cookieCount());
      state.bottles = resize([], bottleCount());
      wasComplete = false;
      render('Added to your bag.');
    }
  });

  // Deep links from the menu: ?size=2, ?mode=combo|bottles, ?pick=<id>, ?bottle=<id>
  const params = new URLSearchParams(location.search);
  const m = params.get('mode');
  const s = Number(params.get('size'));
  if (sizes.includes(s)) state.size = s;
  state.mode = m === 'combo' || m === 'bottles' ? m : 'box';
  state.cookies = resize([], cookieCount());
  state.bottles = resize([], bottleCount());
  const first = params.get('pick');
  const p = first ? productsById.get(first) : undefined;
  if (p?.available && p.type === 'soft' && state.cookies.length) state.cookies[0] = p.id;
  if (p?.available && p.type === 'crunchy-bottle' && state.bottles.length) state.bottles[0] = p.id;
  const b = productsById.get(params.get('bottle') ?? '');
  if (b?.available && b.type === 'crunchy-bottle' && state.bottles.length) state.bottles[0] = b.id;
  render();
}

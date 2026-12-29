import outlets from '../data/outlets.json';
import { storage } from '../lib/cart';
import { outletStatus, type Outlet } from '../lib/hours';
import { formatDateShort, kkNow, weekdayOf } from '../lib/dates';
import { initDrawers } from './drawers';
import { initCart } from './cart-ui';
import { initSearch } from './search';
import { initCarousels } from './carousel';
import './wa-chat';

initDrawers();
initCart();
initSearch();
initCarousels();

/* iOS Safari only applies :active (card press shadow) when a touch listener exists */
document.addEventListener('touchstart', () => {}, { passive: true });

/* Daily Doses tiles: on touch screens the first tap brings a tile forward, the second opens Instagram */
const igGrid = document.querySelector<HTMLElement>('.ig-grid');
if (igGrid) {
  igGrid.addEventListener('click', (e) => {
    const tile = (e.target as HTMLElement).closest<HTMLElement>('.ig-tile');
    if (!tile || tile.classList.contains('is-active') || matchMedia('(hover: hover)').matches) return;
    e.preventDefault();
    igGrid.querySelectorAll('.ig-tile.is-active').forEach((t) => t.classList.remove('is-active'));
    tile.classList.add('is-active');
  });
  document.addEventListener('pointerdown', (e) => {
    if (!igGrid.contains(e.target as Node)) igGrid.querySelectorAll('.ig-tile.is-active').forEach((t) => t.classList.remove('is-active'));
  });
}

/* Every button and sticker gets the next colour in the set, in page order (decision 36) */
{
  const colours = ['--c1', '--c2', '--c3', '--c4', '--c5', '--c6'];
  const skip = '.filter-btn, .mode-tab, .menu-link[aria-current], .btn[disabled], .btn[aria-disabled="true"], .hbtn--white';
  let i = 0;
  document.querySelectorAll<HTMLElement>('.btn, .hbtn, .menu-link, .close-btn, .past-events summary').forEach((el) => {
    if (el.matches(skip)) return;
    const k = i++ % colours.length;
    el.style.setProperty('--fill', `var(${colours[k]})`);
    el.style.setProperty('--shc', `var(--s${k + 1})`); // contrasting shadow colour (Niekki, 17 Dec 2026)
  });
  // The menu's copy of the header bar keeps the same colours as the page header, so nothing changes when it opens.
  const pageHead = document.querySelectorAll<HTMLElement>('header.site-header .hbtn');
  document.querySelectorAll<HTMLElement>('.site-header--menu .hbtn').forEach((el, k) => {
    const fill = pageHead[k]?.style.getPropertyValue('--fill');
    if (fill) el.style.setProperty('--fill', fill);
    const shc = pageHead[k]?.style.getPropertyValue('--shc');
    if (shc) el.style.setProperty('--shc', shc);
  });
  let j = 2;
  document.querySelectorAll<HTMLElement>('.sticker').forEach((el) => {
    el.style.setProperty('--sticker-bg', `var(${colours[j++ % colours.length]})`);
  });
}

/* Home hero, desktop: header buttons start large and shrink to normal size by the end of the hero (Niekki, 29 Dec 2026) */
{
  const hero = document.querySelector<HTMLElement>('#main > .hero');
  const page = document.querySelector<HTMLElement>('header.site-header');
  const heads = document.querySelectorAll<HTMLElement>('.site-header');
  if (hero && page) {
    const desktop = matchMedia('(min-width: 761px)');
    let raf = 0;
    const update = () => {
      raf = 0;
      const end = Math.max(1, hero.offsetTop + hero.offsetHeight - page.offsetHeight);
      const p = Math.min(1, Math.max(0, scrollY / end));
      const grow = desktop.matches ? (1.6 - 0.6 * p).toFixed(3) : '1';
      heads.forEach((h) => h.style.setProperty('--grow', grow));
    };
    heads.forEach((h) => (h.dataset.grow = ''));
    addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(update); }, { passive: true });
    addEventListener('resize', update);
    update();
  }
}

/* Announcement bar: dismissal remembered per announcement id */
const bar = document.querySelector<HTMLElement>('[data-announce]');
if (bar) {
  const key = `noms:announce:${bar.dataset.announce}`;
  if (storage.get(key)) bar.hidden = true;
  bar.querySelector('[data-announce-close]')?.addEventListener('click', () => {
    bar.hidden = true;
    storage.set(key, '1');
  });
}

/* Delivery buttons without a URL yet */
document.addEventListener('click', (e) => {
  if ((e.target as HTMLElement).closest('[data-disabled-link]')) e.preventDefault();
});

/* Live outlet status in Asia/Kuching time, refreshed every minute */
const byId = new Map((outlets as unknown as Outlet[]).map((o) => [o.id, o]));
function updateStatus() {
  document.querySelectorAll<HTMLElement>('[data-outlet-status]').forEach((pill) => {
    const o = byId.get(pill.dataset.outletStatus!);
    if (!o) return;
    const s = outletStatus(o);
    pill.dataset.state = s.state;
    pill.textContent = s.label;
  });
  const today = weekdayOf(kkNow().date);
  document.querySelectorAll('[data-hours-table] tr[data-day]').forEach((tr) => {
    tr.classList.toggle('is-today', (tr as HTMLElement).dataset.day === today);
  });
}
if (document.querySelector('[data-outlet-status], [data-hours-table]')) {
  updateStatus();
  setInterval(updateStatus, 60_000);
}

/* Quantity steppers (product page) */
document.querySelectorAll<HTMLElement>('[data-stepper]').forEach((s) => {
  const input = s.querySelector('input')!;
  const set = (v: number) => (input.value = String(Math.max(1, Math.min(99, v || 1))));
  s.querySelector('[data-step="-1"]')?.addEventListener('click', () => set(Number(input.value) - 1));
  s.querySelector('[data-step="1"]')?.addEventListener('click', () => set(Number(input.value) + 1));
  input.addEventListener('change', () => set(Number(input.value)));
});

/* Menu filter chips (all items stay visible without JS) */
const filters = document.querySelector<HTMLElement>('[data-filters]');
if (filters) {
  filters.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-filter]');
    if (!btn) return;
    const f = btn.dataset.filter!;
    filters.querySelectorAll('[data-filter]').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
    document.querySelectorAll<HTMLElement>('[data-tags]').forEach((cell) => {
      cell.hidden = f !== 'all' && !cell.dataset.tags!.split(' ').includes(f);
    });
    document.querySelectorAll<HTMLElement>('[data-menu-section]').forEach((sec) => {
      sec.hidden = !sec.querySelector('[data-tags]:not([hidden])');
    });
    const status = document.querySelector('[data-filter-status]');
    if (status) status.textContent = `${document.querySelectorAll('[data-tags]:not([hidden])').length} items shown`;
  });
}

/* Seasonal items can only be added to the bag while their drop is on (KK date) */
document.querySelectorAll<HTMLButtonElement>('[data-available-from]').forEach((b) => {
  const today = kkNow().date;
  if (today < b.dataset.availableFrom!) {
    b.disabled = true;
    b.textContent = `Available from ${formatDateShort(b.dataset.availableFrom!)}`;
  } else if (today > b.dataset.availableTo!) {
    b.disabled = true;
    b.textContent = 'No longer available';
  }
});

// Slanted buttons (17 Dec 2026): the tilt is drawn in 3D on ::before, so a fixed perspective made wide buttons swell past
// their box and overlap neighbours. Each button's width goes into --bw so styles scale the perspective and twist with it.
const tiltSel = '.btn, .hbtn, .menu-link, .filter-btn, .mode-tab, .close-btn, .past-events summary';
const tiltRO = new ResizeObserver((entries) => {
  for (const e of entries) (e.target as HTMLElement).style.setProperty('--bw', String(Math.max(40, Math.round(e.borderBoxSize?.[0]?.inlineSize ?? e.contentRect.width))));
});
document.querySelectorAll(tiltSel).forEach((el) => tiltRO.observe(el));

// Build-a-Box teaser: the cookies fall with the scroll. The section is made tall and its stage pinned; each cookie has
// its own slice of the scroll, so they drop one after another and land scattered (with a small overshoot bounce).
// Without JS, or with reduced motion, they simply sit where they land.
const babDrop = document.querySelector<HTMLElement>('[data-bab-drop]');
if (babDrop && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  babDrop.classList.add('is-scrubbed');
  const cookies = [...babDrop.querySelectorAll<HTMLElement>('.bab-drop__drop')];
  const starts = [0, 0.11, 0.22, 0.32, 0.06, 0.17, 0.27, 0.4, 0.14, 0.36];
  const span = 0.6; // each fall takes twice the scroll it used to (Niekki, 17 Dec 2026: 50% slower again)
  const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
  let ticking = false;
  const update = () => {
    ticking = false;
    const r = babDrop.getBoundingClientRect();
    // p runs 0 to 1 from just before the section pins (its top 10% down the screen) until the pinned stage is about to scroll away.
    // 0 as the section's top enters the screen, 1 once it fills the screen (no pinned extra scroll).
    const p = clamp01((innerHeight * 0.92 - r.top) / (innerHeight * 1.3)); // the last cookies land as the section starts to scroll away
    cookies.forEach((c, i) => {
      const x = clamp01((p - (starts[i] ?? 0)) / span);
      const fall = 0.72; // share of the slice spent falling; the rest is the impact, hop and settle
      let y: number, sq = 0;
      if (x < fall) { const f = x / fall; y = 1 - f * f; } // gravity: slow at the top, fast at the bottom
      else {
        const k = (x - fall) / (1 - fall);
        y = 0.035 * Math.sin(Math.PI * Math.min(1, k / 0.55)) * (k < 0.55 ? 1 : 0); // one small hop
        sq = Math.max(0, 1 - k / 0.25) + (k > 0.55 ? Math.max(0, 0.5 - Math.abs(k - 0.62) / 0.14) : 0); // squash on impact and on the second touch
      }
      const crumbs = clamp01((x - fall) / (1 - fall));
      c.style.setProperty('--y', y.toFixed(4));
      c.style.setProperty('--sq', sq.toFixed(3));
      c.style.setProperty('--c', crumbs.toFixed(3));
      c.style.setProperty('--co', x >= fall ? '1' : '0');
    });
  };
  const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  update();
}

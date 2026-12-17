// Drawers and overlays built on <dialog>.showModal(): the page behind becomes inert (focus stays inside),
// Esc closes, focus returns to the opener, and page scroll is locked while open.
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const openers = new Map<string, HTMLElement | null>();
const DURATION = 300;

const setExpanded = (id: string, value: boolean) =>
  document.querySelectorAll(`[aria-controls="${id}"]`).forEach((b) => b.setAttribute('aria-expanded', String(value)));

export function openDrawer(id: string, opener?: HTMLElement | null) {
  const d = document.getElementById(id) as HTMLDialogElement | null;
  if (!d) return;
  if (d.open) return;
  document.querySelectorAll<HTMLDialogElement>('dialog[data-drawer][open]').forEach((o) => closeDrawer(o.id, true, false));
  openers.set(id, opener ?? (document.activeElement as HTMLElement | null));
  // The menu panel starts at the very top of the screen so it covers the announcement banner (decision 40).
  // Its copy of the header bar is pushed down to exactly where the page header sits, so the logo and
  // buttons don't jump when the menu opens (decision 41).
  if (d.classList.contains('menu-panel')) {
    const head = document.querySelector<HTMLElement>('header.site-header');
    const top = head ? Math.max(0, Math.round(head.getBoundingClientRect().top)) : 0;
    d.style.setProperty('--menu-head-offset', `${top}px`);
    // Keep the right-hand buttons clear of where the page scrollbar was.
    d.style.setProperty('--menu-head-gutter', `${Math.max(0, window.innerWidth - document.documentElement.clientWidth)}px`);
  }
  d.showModal();
  document.documentElement.classList.add('is-locked');
  setExpanded(id, true);
  requestAnimationFrame(() => requestAnimationFrame(() => d.classList.add('is-open')));
  d.dispatchEvent(new CustomEvent('drawer:open'));
}

export function closeDrawer(id: string, instant = false, restoreFocus = true) {
  const d = document.getElementById(id) as HTMLDialogElement | null;
  if (!d || !d.open) return;
  d.classList.remove('is-open');
  setExpanded(id, false);
  const finish = () => {
    d.close();
    if (!document.querySelector('dialog[data-drawer][open]')) document.documentElement.classList.remove('is-locked');
    if (restoreFocus) openers.get(id)?.focus();
  };
  if (instant || reduced.matches) finish();
  else setTimeout(finish, DURATION);
}

export function initDrawers() {
  document.addEventListener('click', (e) => {
    const t = e.target as HTMLElement;
    const opener = t.closest<HTMLElement>('[data-drawer-open]');
    if (opener) {
      e.preventDefault();
      openDrawer(opener.dataset.drawerOpen!, opener);
      return;
    }
    // Links inside a drawer (e.g. /menu#soft while already on /menu) close it.
    const link = t.closest<HTMLAnchorElement>('dialog[data-drawer] a[href]:not([href="#"])');
    if (link && !link.target) closeDrawer(link.closest('dialog')!.id, true, false);
    const closer = t.closest<HTMLElement>('[data-drawer-close]');
    if (closer) {
      const d = closer.closest('dialog');
      if (d) closeDrawer(d.id);
    }
  });
  document.querySelectorAll<HTMLDialogElement>('dialog[data-drawer]').forEach((d) => {
    d.addEventListener('cancel', (e) => {
      e.preventDefault();
      closeDrawer(d.id);
    });
    // A click on the backdrop lands on the dialog itself, outside its box.
    d.addEventListener('click', (e) => {
      if (e.target !== d || (e.clientX === 0 && e.clientY === 0)) return; // Firefox reports <select> clicks at 0,0
      const r = d.getBoundingClientRect();
      const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
      if (!inside) closeDrawer(d.id);
    });
  });
}

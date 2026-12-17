const reduced = matchMedia('(prefers-reduced-motion: reduce)');

/** Product carousel: prev/next buttons and a "1 / 13" counter over a scroll-snap track. */
function productCarousel(root: HTMLElement) {
  const track = root.querySelector<HTMLElement>('[data-track]')!;
  const slides = [...track.children] as HTMLElement[];
  const count = root.querySelector<HTMLElement>('[data-count]');
  const prev = root.querySelector<HTMLButtonElement>('[data-prev]');
  const next = root.querySelector<HTMLButtonElement>('[data-next]');
  const step = () => (slides[1] ? slides[1].offsetLeft - slides[0].offsetLeft : track.clientWidth);
  const current = () => Math.min(slides.length - 1, Math.round(track.scrollLeft / step()));
  let raf = 0;
  const update = () => {
    raf = 0;
    const i = current();
    if (count) count.textContent = `${i + 1} / ${slides.length}`;
    if (prev) prev.disabled = track.scrollLeft < 4;
    if (next) next.disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 4;
  };
  track.addEventListener('scroll', () => { raf ||= requestAnimationFrame(update); }, { passive: true });
  const go = (dir: number) => track.scrollBy({ left: dir * step(), behavior: reduced.matches ? 'auto' : 'smooth' });
  prev?.addEventListener('click', () => go(-1));
  next?.addEventListener('click', () => go(1));
  update();
}

/** Review carousel: centred slides, dots, gentle autoplay with a pause button (never with reduced motion). */
function reviewCarousel(root: HTMLElement) {
  const track = root.querySelector<HTMLElement>('[data-track]')!;
  const slides = [...track.children] as HTMLElement[];
  const dots = [...root.querySelectorAll<HTMLButtonElement>('[data-dot]')];
  const pauseBtn = root.querySelector<HTMLButtonElement>('[data-pause]');
  let active = 0;
  let timer = 0;
  const goTo = (i: number, smooth = true) => {
    const s = slides[i];
    track.scrollTo({ left: s.offsetLeft - (track.clientWidth - s.clientWidth) / 2, behavior: smooth && !reduced.matches ? 'smooth' : 'auto' });
  };
  const setActive = (i: number) => {
    active = i;
    slides.forEach((s, j) => s.classList.toggle('is-active', j === i));
    dots.forEach((d, j) => d.setAttribute('aria-current', String(j === i)));
  };
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) setActive(slides.indexOf(e.target as HTMLElement));
  }, { root: track, threshold: 0.6 });
  slides.forEach((s) => io.observe(s));
  dots.forEach((d, i) => d.addEventListener('click', () => { stop(); goTo(i); }));

  const stop = () => {
    clearInterval(timer);
    timer = 0;
    if (pauseBtn) { pauseBtn.textContent = 'Play'; pauseBtn.setAttribute('aria-pressed', 'true'); }
  };
  const start = () => {
    if (reduced.matches) return;
    timer = window.setInterval(() => goTo((active + 1) % slides.length), 6000);
    if (pauseBtn) { pauseBtn.textContent = 'Pause'; pauseBtn.setAttribute('aria-pressed', 'false'); }
  };
  pauseBtn?.addEventListener('click', () => (timer ? stop() : start()));
  if (pauseBtn && reduced.matches) pauseBtn.hidden = true;
  track.addEventListener('pointerdown', stop);
  root.addEventListener('focusin', (e) => { if (e.target !== pauseBtn) stop(); });
  setActive(0);
  start();
}

export function initCarousels() {
  document.querySelectorAll<HTMLElement>('[data-carousel]').forEach(productCarousel);
  document.querySelectorAll<HTMLElement>('[data-reviews]').forEach(reviewCarousel);
}

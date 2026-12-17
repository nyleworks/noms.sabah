interface Entry { name: string; url: string; price: string; img: string; keywords: string }
let index: Entry[] | null = null;

const norm = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^\w\s]/g, ' ');

export function initSearch() {
  const dialog = document.getElementById('search-overlay');
  const input = document.querySelector<HTMLInputElement>('[data-search-input]');
  const list = document.querySelector<HTMLUListElement>('[data-search-results]');
  const status = document.querySelector<HTMLElement>('[data-search-status]');
  if (!dialog || !input || !list || !status) return;

  dialog.addEventListener('drawer:open', async () => {
    input.focus();
    if (!index) {
      try { index = await (await fetch('/search.json')).json(); } catch { index = []; }
    }
    run();
  });
  document.querySelector('[data-search-form]')?.addEventListener('submit', (e) => {
    e.preventDefault();
    list.querySelector('a')?.click();
  });

  const run = () => {
    const q = norm(input.value.slice(0, 60)).trim();
    const terms = q.split(/\s+/).filter(Boolean);
    const hits = !terms.length ? [] : (index ?? []).filter((e) => terms.every((t) => e.keywords.includes(t))).slice(0, 12);
    list.replaceChildren(...hits.map((h) => {
      const a = document.createElement('a');
      a.href = h.url;
      const img = Object.assign(document.createElement('img'), { src: h.img, alt: '', width: 48, height: 53 });
      const name = Object.assign(document.createElement('span'), { textContent: h.name });
      const price = Object.assign(document.createElement('span'), { className: 'price', textContent: h.price });
      a.append(img, name, price);
      const li = document.createElement('li');
      li.append(a);
      return li;
    }));
    status.textContent = terms.length ? `${hits.length} result${hits.length === 1 ? '' : 's'}` : '';
  };
  input.addEventListener('input', run);
}

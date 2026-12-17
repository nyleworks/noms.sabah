import { clean, waLink } from '../lib/whatsapp';

type Field = { label: string; options: string[] };

const root = document.querySelector<HTMLElement>('[data-wa-chat]');
const fab = document.querySelector<HTMLButtonElement>('.fab');

if (root && fab) {
  const outlets: string[] = JSON.parse(root.dataset.outlets || '[]');
  const number = root.dataset.number || '';
  const form = root.querySelector<HTMLFormElement>('[data-wa-form]')!;
  const servicesEl = root.querySelector<HTMLElement>('[data-wa-services]')!;
  const fieldsEl = root.querySelector<HTMLElement>('[data-wa-fields]')!;
  const note = root.querySelector<HTMLElement>('[data-wa-note]')!;
  const noteLabel = root.querySelector<HTMLElement>('[data-wa-note-label]')!;
  const noteInput = root.querySelector<HTMLTextAreaElement>('[data-wa-note-input]')!;
  const go = root.querySelector<HTMLButtonElement>('[data-wa-go]')!;

  const services: Record<string, Field[]> = {
    'Pickup order': [
      { label: 'Outlet', options: outlets },
      { label: 'Pickup', options: ['Today', 'Tomorrow', 'This weekend'] },
    ],
    'Gift boxes': [
      { label: 'Occasion', options: ['Birthday', 'Corporate', 'Festive', 'Just because'] },
      { label: 'Boxes', options: ['1', '2–5', '6–10', '10+'] },
    ],
    'Event or bulk order': [
      { label: 'Event', options: ['Wedding', 'Party', 'Corporate', 'School / community'] },
      { label: 'Guests', options: ['Under 50', '50–100', '100–300', '300+'] },
    ],
    'Outlet hours & location': [{ label: 'Outlet', options: [...outlets, 'All'] }],
    'Other inquiry': [],
  };

  let service = '';
  const picks: Record<string, string> = {};

  const chips = (name: string, options: string[], onPick: (v: string) => void, cls = 'wa-chat__chip') => {
    const wrap = document.createElement('div');
    wrap.className = 'wa-chat__chips';
    options.forEach((o) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = cls;
      b.textContent = o;
      b.setAttribute('aria-pressed', 'false');
      b.dataset.group = name;
      b.addEventListener('click', () => {
        wrap.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
        onPick(o);
      });
      wrap.append(b);
    });
    return wrap;
  };

  const renderFields = () => {
    fieldsEl.replaceChildren();
    for (const k of Object.keys(picks)) delete picks[k];
    for (const f of services[service]) {
      const fs = document.createElement('fieldset');
      fs.className = 'wa-chat__group';
      const lg = document.createElement('legend');
      lg.textContent = f.label;
      fs.append(lg, chips(f.label, f.options, (v) => (picks[f.label] = v)));
      fieldsEl.append(fs);
    }
    const other = service === 'Other inquiry';
    note.hidden = false;
    noteLabel.textContent = other ? 'Your question' : 'Anything else?';
    noteInput.placeholder = other ? 'Type your question' : 'Optional';
    update();
  };

  const update = () => {
    go.disabled = !service || (service === 'Other inquiry' && !clean(noteInput.value, 300));
  };

  servicesEl.append(chips('service', Object.keys(services), (v) => { service = v; renderFields(); }, 'wa-chat__service'));
  noteInput.addEventListener('input', update);

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (go.disabled) return;
    const lines = ['Hi NOMS!', `Service: ${service}`, ...Object.entries(picks).map(([k, v]) => `${k}: ${v}`)];
    const extra = clean(noteInput.value, 300);
    if (extra) lines.push(service === 'Other inquiry' ? `Question: ${extra}` : `Note: ${extra}`);
    window.open(waLink(number, lines.join('\n')), '_blank', 'noopener');
  });

  const open = (on: boolean) => {
    root.hidden = !on;
    fab.setAttribute('aria-expanded', String(on));
  };
  fab.setAttribute('aria-expanded', 'false');
  fab.addEventListener('click', () => open(root.hidden));
  root.querySelector('[data-wa-close]')!.addEventListener('click', () => open(false));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !root.hidden) open(false); });
}

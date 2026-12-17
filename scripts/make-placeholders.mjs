// Generates placeholder art: cookie/bottle/box SVGs, person figures, logo and
// mascot placeholder PNGs. Re-run with `npm run placeholders`. It never
// overwrites a mascot or logo file that is not a placeholder (real art wins).
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const ph = path.join(root, 'src/assets/placeholders');
const brandSrc = path.join(root, 'src/assets/brand');
const brandPub = path.join(root, 'public/brand');
for (const d of [ph, brandSrc, brandPub]) fs.mkdirSync(d, { recursive: true });

const C = { teal: '#8BCBBD', mint: '#7FDBCE', mintBright: '#71EACB', orange: '#F79146', brown: '#4A2015', cookie: '#E0A058', pink: '#F8A090', cream: '#FBF7F2' };
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/'/g, '&#39;');
const products = JSON.parse(fs.readFileSync(path.join(root, 'src/data/products.json'), 'utf8'));

const tints = {
  'pistachio-dubai-kunafa': ['#E3B76A', '#7FA94E'], 'classic-og': ['#D99A52', '#4A2015'],
  'red-velvet-cream-cheese': ['#B8323A', '#FFF4E6'], 'triple-chocolate-smores': ['#6A3A24', '#FFF4E6'],
  'sea-salt-choco-crunch': ['#DDA65E', '#3A1A10'], 'blackout-cocoa-crunch': ['#2E1B14', '#7A5240'],
  matcha: ['#9CC46E', '#FFF8E7'], 'raspberry-cheesecake': ['#E9B46E', '#D9416A'],
  biscoffee: ['#C27A3A', '#7A3E16'], 'mili-dinosaur': ['#6B3B22', '#D8B48A'],
  'macadamia-white-choc-crunch': ['#E9C27E', '#FFF8E7'],
};
const tintFor = (id) => tints[id.replace(/^bottle-/, '')] ?? [C.cookie, C.brown];
const label = (name, y) => `<text x="200" y="${y}" text-anchor="middle" font-family="Fredoka, Nunito, Arial, sans-serif" font-size="22" font-weight="600" fill="${C.brown}">${esc(name)}</text>`;
const chips = (cx, cy, r, color, n = 9, seed = 1) => {
  let out = '';
  for (let i = 0; i < n; i++) {
    const a = (i * 137.5 + seed * 40) * (Math.PI / 180);
    const d = r * (0.25 + ((i * 0.37 + seed * 0.13) % 0.6));
    out += `<ellipse cx="${(cx + Math.cos(a) * d).toFixed(1)}" cy="${(cy + Math.sin(a) * d).toFixed(1)}" rx="${(r * 0.09).toFixed(1)}" ry="${(r * 0.07).toFixed(1)}" fill="${color}" transform="rotate(${i * 33} ${(cx + Math.cos(a) * d).toFixed(1)} ${(cy + Math.sin(a) * d).toFixed(1)})"/>`;
  }
  return out;
};
const cookieShape = (cx, cy, r, dough, chip, seed) =>
  `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${dough}" stroke="${C.brown}" stroke-width="${Math.max(3, r / 18).toFixed(1)}"/>` +
  `<circle cx="${cx - r * 0.25}" cy="${cy - r * 0.3}" r="${r * 0.35}" fill="#ffffff" opacity="0.12"/>` + chips(cx, cy, r, chip, 9, seed);

const cookieSvg = (p) => {
  const [dough, chip] = tintFor(p.id);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 440" width="400" height="440" role="img" aria-label="Placeholder illustration: ${esc(p.name)} cookie">
<circle cx="200" cy="190" r="170" fill="${p.color}"/>
${cookieShape(200, 190, 130, dough, chip, p.name.length)}
${p.specialty ? `<path d="M318 70l10 22 24 3-18 16 5 24-21-12-21 12 5-24-18-16 24-3z" fill="${C.orange}" stroke="${C.brown}" stroke-width="4" stroke-linejoin="round"/>` : ''}
${label(p.name.length > 30 ? p.name.split(' / ')[0] : p.name, 420)}
</svg>`;
};

const bottleSvg = (p) => {
  const [dough, chip] = tintFor(p.id);
  let minis = '';
  const pos = [[170, 250], [230, 255], [200, 215], [160, 300], [240, 300], [200, 290], [175, 340], [228, 342], [200, 330]];
  pos.forEach(([x, y], i) => { minis += cookieShape(x, y, 26, dough, chip, i); });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 440" width="400" height="440" role="img" aria-label="Placeholder illustration: ${esc(p.name)} mini crunchy cookie bottle">
<circle cx="200" cy="200" r="170" fill="${p.color}"/>
<rect x="160" y="70" width="80" height="44" rx="10" fill="${C.orange}" stroke="${C.brown}" stroke-width="7"/>
<path d="M150 114h100c20 0 40 20 40 46v178c0 18-14 30-32 30H142c-18 0-32-12-32-30V160c0-26 20-46 40-46z" fill="#FFFFFF" fill-opacity="0.65" stroke="${C.brown}" stroke-width="7"/>
${minis}
<rect x="140" y="170" width="120" height="30" rx="8" fill="${C.teal}" stroke="${C.brown}" stroke-width="4"/>
<text x="200" y="192" text-anchor="middle" font-family="Fredoka, Arial, sans-serif" font-size="18" font-weight="700" fill="${C.brown}">NOMS</text>
${label(p.name, 420)}
</svg>`;
};

const boxSvg = (name, title, fill, n, lid) => {
  let cookies = '';
  const cols = n <= 2 ? 2 : n === 3 ? 3 : n <= 4 ? 2 : 3;
  const rows = Math.ceil(n / cols);
  const ids = Object.keys(tints);
  for (let i = 0; i < n; i++) {
    const cx = 200 + ((i % cols) - (cols - 1) / 2) * 92;
    const cy = 220 + (Math.floor(i / cols) - (rows - 1) / 2) * 92;
    const [d, c] = tints[ids[(i * 3) % ids.length]];
    cookies += cookieShape(cx, cy, 40, d, c, i);
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 440" width="400" height="440" role="img" aria-label="Placeholder illustration: ${esc(title)}">
<circle cx="200" cy="200" r="170" fill="${C.mint}"/>
<rect x="70" y="${220 - rows * 46 - 22}" width="260" height="${rows * 92 + 44}" rx="22" fill="${fill}" stroke="${C.brown}" stroke-width="7"/>
${cookies}
${lid ? `<path d="M120 ${220 - rows * 46 - 22}c20-40 60-40 80 0c20-40 60-40 80 0" fill="none" stroke="${lid}" stroke-width="12" stroke-linecap="round"/>` : ''}
${label(title, 420)}
</svg>`;
};

const personSvg = (shirt, hair, i) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 380" width="300" height="380" role="img" aria-label="Placeholder figure ${i} — replace with a real photo">
<rect x="6" y="6" width="288" height="368" rx="40" fill="${C.mint}" stroke="#FFFFFF" stroke-width="10"/>
<path d="M60 380c0-90 40-140 90-140s90 50 90 140z" fill="${shirt}" stroke="${C.brown}" stroke-width="7"/>
<circle cx="150" cy="150" r="62" fill="${C.cookie}" stroke="${C.brown}" stroke-width="7"/>
<path d="M88 140c0-50 30-72 62-72s62 22 62 72c-20-24-44-30-62-30s-42 6-62 30z" fill="${hair}" stroke="${C.brown}" stroke-width="7" stroke-linejoin="round"/>
<circle cx="128" cy="158" r="6" fill="${C.brown}"/><circle cx="172" cy="158" r="6" fill="${C.brown}"/>
<circle cx="116" cy="178" r="10" fill="${C.pink}"/><circle cx="184" cy="178" r="10" fill="${C.pink}"/>
<path d="M132 186q18 16 36 0" fill="none" stroke="${C.brown}" stroke-width="6" stroke-linecap="round"/>
<rect x="70" y="330" width="160" height="34" rx="17" fill="#FFFFFF" stroke="${C.brown}" stroke-width="4"/>
<text x="150" y="353" text-anchor="middle" font-family="Arial, sans-serif" font-size="16" font-weight="700" fill="${C.brown}">PLACEHOLDER</text>
</svg>`;

// Mascot placeholder: generic blob in brand colours, clearly labelled. NOT the real mascot.
const mascotSvg = (pose) => {
  const props = {
    wave: `<path d="M420 250c40-40 60-80 50-110" fill="none" stroke="${C.brown}" stroke-width="18" stroke-linecap="round"/>${cookieShape(150, 400, 48, C.cookie, C.brown, 2)}`,
    chef: `<path d="M210 120c-40 0-50-60 0-60c10-40 70-40 90-10c40-20 80 20 60 60c0 10-10 20-20 20v20H230v-20c-10 0-20-5-20-10z" fill="#FFFFFF" stroke="${C.brown}" stroke-width="10"/><rect x="330" y="380" width="180" height="26" rx="10" fill="#C9C9C9" stroke="${C.brown}" stroke-width="8"/>${cookieShape(370, 362, 26, C.cookie, C.brown, 1)}${cookieShape(430, 362, 26, C.cookie, C.brown, 2)}${cookieShape(490, 362, 26, C.cookie, C.brown, 3)}`,
    hug: cookieShape(300, 400, 110, C.cookie, C.brown, 4),
    jump: `<path d="M180 520l-30 40M420 520l30 40" stroke="${C.brown}" stroke-width="18" stroke-linecap="round"/>${cookieShape(470, 230, 45, C.cookie, C.brown, 5)}`,
    wink: `<path d="M300 440c-60-40-90-70-60-100c20-20 50-10 60 10c10-20 40-30 60-10c30 30 0 60-60 100z" fill="${C.cookie}" stroke="${C.brown}" stroke-width="10"/>`,
  }[pose];
  const eyes = pose === 'hug' ? `<path d="M235 250q20 15 40 0M325 250q20 15 40 0" fill="none" stroke="${C.brown}" stroke-width="10" stroke-linecap="round"/>`
    : pose === 'wink' ? `<circle cx="255" cy="250" r="14" fill="${C.brown}"/><path d="M325 252q20 -14 40 0" fill="none" stroke="${C.brown}" stroke-width="10" stroke-linecap="round"/>`
    : `<circle cx="255" cy="250" r="14" fill="${C.brown}"/><circle cx="345" cy="250" r="14" fill="${C.brown}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" width="600" height="600">
<ellipse cx="300" cy="330" rx="200" ry="190" fill="#FFFFFF"/>
<ellipse cx="300" cy="330" rx="180" ry="170" fill="${C.mintBright}" stroke="${C.brown}" stroke-width="12"/>
<path d="M240 170c-10-50 30-80 60-60c10-40 70-40 70 10c30-10 50 30 20 50" fill="${C.orange}" stroke="${C.brown}" stroke-width="12" stroke-linejoin="round"/>
${eyes}
<circle cx="220" cy="300" r="22" fill="${C.pink}"/><circle cx="380" cy="300" r="22" fill="${C.pink}"/>
<path d="M270 310q30 30 60 0" fill="none" stroke="${C.brown}" stroke-width="10" stroke-linecap="round"/>
${props}
<rect x="110" y="540" width="380" height="44" rx="22" fill="${C.brown}"/>
<text x="300" y="570" text-anchor="middle" font-family="Arial, sans-serif" font-size="22" font-weight="700" fill="#FFFFFF">PLACEHOLDER: mascot-${pose}</text>
</svg>`;
};

const logoSvg = (fg = '#FFFFFF', bg = C.teal) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512" role="img" aria-label="NOMS — One Bite Just Isn't Enough">
<defs><mask id="bite"><rect width="512" height="512" fill="#fff"/><circle cx="250" cy="200" r="26" fill="#000"/><circle cx="268" cy="226" r="20" fill="#000"/></mask></defs>
<circle cx="256" cy="256" r="250" fill="${bg}"/>
<text x="118" y="290" text-anchor="middle" font-family="Fredoka, Arial Rounded MT Bold, Arial, sans-serif" font-size="128" font-weight="700" fill="${fg}">N</text>
<g mask="url(#bite)"><circle cx="208" cy="246" r="52" fill="${C.cookie}" stroke="${fg}" stroke-width="10"/>${chips(208, 246, 52, C.brown, 6, 3)}</g>
<text x="358" y="290" text-anchor="middle" font-family="Fredoka, Arial Rounded MT Bold, Arial, sans-serif" font-size="128" font-weight="700" fill="${fg}">MS</text>
<text x="256" y="360" text-anchor="middle" font-family="Fredoka, Arial, sans-serif" font-size="30" font-weight="600" fill="${fg}">One Bite Just Isn't Enough</text>
</svg>`;

const write = (dir, name, svg) => fs.writeFileSync(path.join(dir, name), svg.trim() + '\n');

for (const p of products) write(ph, path.basename(p.image), p.type === 'soft' ? cookieSvg(p) : bottleSvg(p));
write(ph, 'box-2.svg', boxSvg('box-2', 'Soft Cookie Box (2 pcs)', '#FFFFFF', 2));
write(ph, 'box-4.svg', boxSvg('box-4', 'Build-a-Box (4 pcs)', '#FFFFFF', 4));
write(ph, 'combo.svg', boxSvg('combo', 'Combo Set', C.orange, 2));
write(ph, 'bottle-set.svg', bottleSvg({ id: 'bottle-sea-salt-choco-crunch', name: 'Mini Bottle Set (2)', color: C.pink }));
write(ph, 'box-cny.svg', boxSvg('box-cny', 'CNY Prosperity Box', '#D9413A', 6, '#F2C14E'));
write(ph, 'box-valentine.svg', boxSvg('box-valentine', 'Sweetheart Box', C.pink, 4, '#FFFFFF'));
write(ph, 'person-1.svg', personSvg(C.orange, C.brown, 1));
write(ph, 'person-2.svg', personSvg(C.teal, '#2E1B14', 2));
write(ph, 'person-3.svg', personSvg(C.pink, '#6B3B22', 3));

// Brand placeholders: only written when the file is missing (real art is never overwritten).
const missing = (f) => !fs.existsSync(f);
const logoPath = path.join(brandPub, 'noms-logo.svg');
if (missing(logoPath)) write(brandPub, 'noms-logo.svg', logoSvg());
write(path.join(root, 'public'), 'favicon.svg', logoSvg());
if (missing(path.join(brandPub, 'noms-logo.png'))) await sharp(Buffer.from(logoSvg())).resize(512).png().toFile(path.join(brandPub, 'noms-logo.png'));
for (const pose of ['wave', 'chef', 'hug', 'jump', 'wink']) {
  const out = path.join(brandSrc, `mascot-${pose}.png`);
  if (missing(out)) await sharp(Buffer.from(mascotSvg(pose))).png().toFile(out);
}
console.log('placeholders written');

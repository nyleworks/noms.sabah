// Build-time Open Graph images: brand colours + logo + mascot (or the flavour's art).
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import type { APIRoute } from 'astro';
import products from '../../data/products.json';

const pages: Record<string, { title: string; art: string }> = {
  home: { title: "One Bite Just Isn't Enough", art: 'brand/mascot-wave.png' },
  menu: { title: 'The NOMS Menu', art: 'brand/mascot-wave.png' },
  'build-a-box': { title: 'Build Your Own Cookie Box', art: 'brand/mascot-chef.png' },
  'pop-ups': { title: 'Pop-ups & Collabs in KK', art: 'brand/mascot-jump.png' },
  'find-us': { title: '4 Outlets in Kota Kinabalu', art: 'brand/mascot-wave.png' },
  'event-orders': { title: 'Event & Custom Orders', art: 'brand/mascot-chef.png' },
  about: { title: 'Baked in KK', art: 'brand/mascot-hug.png' },
  faq: { title: 'Questions? Answered.', art: 'brand/mascot-hug.png' },
  contact: { title: 'Say Hello to NOMS', art: 'brand/mascot-wave.png' },
};
for (const p of products) pages[`product-${p.slug}`] = { title: p.name, art: p.image };

export function getStaticPaths() {
  return Object.keys(pages).map((key) => ({ params: { key } }));
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
function wrap(text: string, max = 18) {
  const lines: string[] = [];
  for (const word of text.split(' ')) {
    const last = lines.at(-1);
    if (last && (last + ' ' + word).length <= max) lines[lines.length - 1] = last + ' ' + word;
    else lines.push(word);
  }
  return lines.slice(0, 4);
}

export const GET: APIRoute = async ({ params }) => {
  const page = pages[params.key!];
  const lines = wrap(page.title);
  const size = lines.length > 3 ? 64 : 78;
  const bg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
    <rect width="1200" height="630" fill="#8EDBD2"/>
    <rect x="24" y="24" width="1152" height="582" rx="48" fill="none" stroke="#0D4A52" stroke-width="8"/>
    <circle cx="1010" cy="330" r="250" fill="#7FDBCE"/>
    ${lines.map((l, i) => `<text x="80" y="${250 + i * (size + 8)}" font-family="Fredoka, Helvetica, Arial, sans-serif" font-size="${size}" font-weight="700" fill="#0D4A52">${esc(l)}</text>`).join('')}
    <rect x="80" y="${270 + lines.length * (size + 8)}" width="420" height="60" rx="16" fill="#FFC48F" stroke="#0D4A52" stroke-width="5"/>
    <text x="290" y="${311 + lines.length * (size + 8)}" text-anchor="middle" font-family="Fredoka, Arial, sans-serif" font-size="30" font-weight="700" fill="#0D4A52">Cookies · Kota Kinabalu</text>
  </svg>`;
  const root = process.cwd();
  const logo = await sharp(path.join(root, 'public/brand/noms-logo.png')).resize(150, 150).png().toBuffer();
  const art = await sharp(fs.readFileSync(path.join(root, 'src/assets', page.art))).resize(470, 470, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
  const png = await sharp(Buffer.from(bg))
    .composite([{ input: logo, left: 76, top: 56 }, { input: art, left: 690, top: 90 }])
    .png({ compressionLevel: 9 })
    .toBuffer();
  return new Response(new Uint8Array(png), { headers: { 'Content-Type': 'image/png' } });
};

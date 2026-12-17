import products from '../data/products.json';
import pricing from '../data/pricing.json';
import { asset, thumb } from '../lib/images';
import { formatRM, singlePriceSen } from '../lib/pricing';

const norm = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^\w\s]/g, ' ');

export const GET = async () => {
  const entries = [
    ...(await Promise.all(products.map(async (p) => ({
      name: p.name + (p.type === 'crunchy-bottle' ? ' (mini bottle)' : p.specialty ? ' ★' : ''),
      url: `/menu/${p.slug}`,
      price: p.type === 'soft' ? formatRM(singlePriceSen(p.id)!) : `Set of 2 ${formatRM(pricing.bottleSet.priceSen)}`,
      img: await thumb(p.image, 160),
      keywords: norm(`${p.name} ${p.type === 'soft' ? 'soft cookie' : 'crunchy mini bottle'} ${p.specialty ? 'specialty' : ''} ${p.tags.join(' ')} ${p.shortDescription}`),
    })))),
    { name: 'Build-a-Box', url: '/build-a-box', price: `from ${formatRM(pricing.boxes[0].priceSen)}`, img: asset('placeholders/box-4.svg').src, keywords: norm('build a box gift mix flavours 6 box combo set bottle') },
    { name: 'Event & custom orders', url: '/event-orders', price: '', img: asset('placeholders/box-valentine.svg').src, keywords: norm('event wedding birthday corporate custom booth bulk order') },
  ];
  return new Response(JSON.stringify(entries), { headers: { 'Content-Type': 'application/json' } });
};

import type { ImageMetadata } from 'astro';
import { getImage } from 'astro:assets';

// Every image under src/assets, keyed by its path relative to src/assets ("placeholders/cookie-matcha.svg").
// To use a real photo: drop it into src/assets/products/ and point the data file's "image" at it.
const files = import.meta.glob<ImageMetadata>('/src/assets/**/*.{svg,png,jpg,jpeg,webp,avif}', { eager: true, import: 'default' });

export function asset(path: string): ImageMetadata {
  const img = files[`/src/assets/${path}`];
  if (!img) throw new Error(`Image not found in src/assets: ${path}`);
  return img;
}

export const mascot = (pose: 'wave' | 'chef' | 'hug' | 'jump' | 'wink') => asset(`brand/mascot-${pose}.png`);

// Small WebP thumbnail URL for images used outside <Picture> (cart, builder, search, menu cards). SVGs pass through.
export async function thumb(path: string, width = 240): Promise<string> {
  const img = asset(path);
  if (img.format === 'svg') return img.src;
  return (await getImage({ src: img, width: Math.min(width, img.width), format: 'webp' })).src;
}

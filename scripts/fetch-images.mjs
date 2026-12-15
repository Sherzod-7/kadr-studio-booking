// Higgsfield’da yaratilgan suratlarni yuklab olib, WebP’ga siqadi va
// src/data/media.generated.ts manifestini yozadi.
//
//   npm run images            → yuklab oladi: public/media/*.webp (sayt o‘z suratlaridan ishlaydi)
//   npm run images -- --remote → yuklamaydi: sayt suratlarni to‘g‘ridan-to‘g‘ri Higgsfield CDN’idan oladi
//   npm run images -- --from <papka> → oldindan yuklangan kadr-<nom>.webp fayllaridan (masalan, Downloads)
//
// Suratlar ro‘yxati: scripts/higgsfield-images.json
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve as resolvePath } from 'node:path';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = join(ROOT, 'public', 'media');
const MANIFEST_TS = join(ROOT, 'src', 'data', 'media.generated.ts');
const list = JSON.parse(await readFile(join(ROOT, 'scripts', 'higgsfield-images.json'), 'utf8'));

const STUDIO_WIDTHS = [480, 800, 1200];
const BG_WIDTHS = [1280, 1920, 2560];
const remoteOnly = process.argv.includes('--remote');
const fromIdx = process.argv.indexOf('--from');
const fromDir = fromIdx > -1 ? resolvePath(process.argv[fromIdx + 1]) : null;
/** Suratni olish: --from papkasidan (kadr-<nom>.webp) yoki Higgsfield CDN’idan. */
const getImage = (name, file) => (fromDir ? readFile(join(fromDir, `kadr-${name}.webp`)) : download(list.base + file));

const toHex = ({ r, g, b }) => `#${[r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;

async function download(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return Buffer.from(await res.arrayBuffer());
}

async function convert(sharp, buf, name, widths, quality) {
  const img = sharp(buf);
  const { dominant } = await img.stats();
  const files = [];
  for (const w of widths) {
    const file = `${name}-${w}.webp`;
    await sharp(buf).resize({ width: w, withoutEnlargement: true }).webp({ quality }).toFile(join(OUT_DIR, file));
    files.push({ file, w });
  }
  return {
    src: `media/${files[Math.min(1, files.length - 1)].file}`,
    srcSet: files.map((f) => `media/${f.file} ${f.w}w`).join(', '),
    color: toHex(dominant),
  };
}

const remote = (file, color) => ({ src: list.base + file, color });

async function build() {
  const studios = {};
  const backgrounds = {};
  if (remoteOnly) {
    for (const [id, files] of Object.entries(list.studios)) studios[id] = files.map((f) => remote(f, '#d9d4cc'));
    for (const [season, f] of Object.entries(list.backgrounds)) backgrounds[season] = remote(f, '#8aa6b8');
    return { studios, backgrounds, mode: 'remote' };
  }
  const { default: sharp } = await import('sharp');
  await mkdir(OUT_DIR, { recursive: true });
  for (const [id, files] of Object.entries(list.studios)) {
    studios[id] = [];
    for (const [i, f] of files.entries()) {
      process.stdout.write(`studiya ${id} #${i + 1}… `);
      studios[id].push(await convert(sharp, await getImage(`${id}-${i + 1}`, f), `${id}-${i + 1}`, STUDIO_WIDTHS, 72));
      console.log('ok');
    }
  }
  for (const [season, f] of Object.entries(list.backgrounds)) {
    process.stdout.write(`fon ${season}… `);
    backgrounds[season] = await convert(sharp, await getImage(`bg-${season}`, f), `bg-${season}`, BG_WIDTHS, 70);
    console.log('ok');
  }
  return { studios, backgrounds, mode: 'local' };
}

const data = await build();
const ts = `// Avtomatik yaratilgan fayl: scripts/fetch-images.mjs (${data.mode}). Qo‘lda tahrirlamang.
export interface MediaImage { src: string; srcSet?: string; color: string }
export const MEDIA_MODE: 'local' | 'remote' = ${JSON.stringify(data.mode)};
export const studioPhotos: Record<string, MediaImage[]> = ${JSON.stringify(data.studios, null, 2)};
export const seasonBackgrounds: Record<'spring' | 'summer' | 'autumn' | 'winter', MediaImage> = ${JSON.stringify(data.backgrounds, null, 2)};
`;
await writeFile(MANIFEST_TS, ts);
console.log(`Tayyor: ${MANIFEST_TS} (${data.mode})`);

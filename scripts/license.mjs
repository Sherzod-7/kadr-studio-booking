// Demo litsenziya kodini yaratish: npm run license -- pro   (yoki: standard)
// Kodning o‘zi faqat ekranga chiqadi; src/data/licenses.json ga uning SHA-256 xeshi yoziladi
// (sayt ham, backend ham kodni shu ro‘yxat bo‘yicha tekshiradi).
import { createHash, randomInt } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const FILE = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'data', 'licenses.json');
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // 0/O, 1/I chalkashmasin
const plan = (process.argv[2] ?? 'pro').toLowerCase();
if (plan !== 'pro' && plan !== 'standard') {
  console.error('Tarif: pro yoki standard');
  process.exit(1);
}
const count = Math.max(1, Number(process.argv[3] ?? 1));
const part = () => Array.from({ length: 4 }, () => ALPHABET[randomInt(ALPHABET.length)]).join('');
const normalize = (code) => code.toUpperCase().replace(/[^A-Z0-9]/g, '');

let list = [];
try {
  list = JSON.parse(await readFile(FILE, 'utf8'));
} catch {
  list = [];
}
for (let i = 0; i < count; i++) {
  const code = `KADR-${plan === 'pro' ? 'PRO' : 'STD'}-${part()}-${part()}`;
  list.push({ plan, hash: createHash('sha256').update(normalize(code)).digest('hex') });
  console.log(`${plan.padEnd(8)} ${code}`);
}
await writeFile(FILE, `${JSON.stringify(list, null, 2)}\n`);
console.log(`Saqlandi: ${FILE} (${list.length} ta xesh)`);

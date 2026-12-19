// Login blokini qo‘lda ochish: npm run unlock  — hammasini, npm run unlock -- <ip> — bitta IP’ni.
// Ishlab turgan server faylni o‘zi qayta o‘qiydi.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const file = join(dirname(fileURLToPath(import.meta.url)), '.data', 'lockouts.json');
if (!existsSync(file)) {
  console.log('Bloklangan IP yo‘q.');
  process.exit(0);
}
const data = JSON.parse(readFileSync(file, 'utf8'));
const ip = process.argv[2];
if (ip) {
  if (!(ip in data)) {
    console.log(`${ip} ro‘yxatda yo‘q. Mavjudlari: ${Object.keys(data).join(', ') || '—'}`);
    process.exit(1);
  }
  delete data[ip];
  writeFileSync(file, JSON.stringify(data, null, 2));
  console.log(`${ip} blokdan chiqarildi.`);
} else {
  writeFileSync(file, '{}');
  console.log(`${Object.keys(data).length} ta IP blokdan chiqarildi.`);
}

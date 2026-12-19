// Kadr — kichik backend (qo‘shimcha kutubxonalarsiz, faqat Node.js).
//   • POST /api/auth/login   { login, password } → { token, user }
//                            401 { attemptsLeft } · 423 { until | forever } — 5 ta xatodan keyin blok
//   • GET  /api/auth/lock    → { locked, attemptsLeft | until | forever }  (shu IP uchun)
//   • GET  /api/auth/me      Authorization: Bearer <token> → { user }
//   • POST /api/auth/logout  → 204
//   • POST /api/license/activate { code } → { user }   (Bearer token; obunani litsenziya kodi bilan faollashtirish)
//   • POST /api/license/reset             → { user }   (demo: bepul tarifga qaytish)
//   • GET  /api/health       → { ok: true }
// Production rejimida (npm start) dist/ papkasidagi tayyor saytni ham shu server beradi.
//
// Parollar server/users.json faylida scrypt xeshi ko‘rinishida saqlanadi (ochiq parol yo‘q).
// Token — HMAC-SHA256 bilan imzolangan qisqa JSON (JWT’ga o‘xshash), 7 kun amal qiladi.
import { createServer } from 'node:http';
import { createHash, createHmac, randomBytes, scrypt as scryptCb, timingSafeEqual } from 'node:crypto';
import { createReadStream, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { dirname, extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const scrypt = promisify(scryptCb);
const ROOT = dirname(fileURLToPath(import.meta.url));
const DIST = resolve(ROOT, '..', 'dist');
const PORT = Number(process.env.PORT) || 8787;
const TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;

// ---------- maxfiy kalit (tokenlarni imzolash uchun) ----------
function loadSecret() {
  if (process.env.KADR_SECRET) return process.env.KADR_SECRET;
  const dir = join(ROOT, '.data');
  const file = join(dir, 'secret');
  if (existsSync(file)) return readFileSync(file, 'utf8').trim();
  mkdirSync(dir, { recursive: true });
  const s = randomBytes(32).toString('hex');
  writeFileSync(file, s, { mode: 0o600 });
  return s;
}
const SECRET = loadSecret();

// ---------- foydalanuvchilar ----------
const users = JSON.parse(readFileSync(join(ROOT, 'users.json'), 'utf8'));

// Litsenziya bilan faollashtirilgan tariflar (server/.data/plans.json — git’ga tushmaydi).
// Faqat joriy kirish uchun: har bir muvaffaqiyatli login’da foydalanuvchining yozuvi o‘chiriladi.
const PLANS_FILE = join(ROOT, '.data', 'plans.json');
let planOverrides = {};
try {
  planOverrides = JSON.parse(readFileSync(PLANS_FILE, 'utf8'));
} catch {
  planOverrides = {};
}
function savePlans() {
  mkdirSync(join(ROOT, '.data'), { recursive: true });
  writeFileSync(PLANS_FILE, JSON.stringify(planOverrides, null, 2));
}
const planOf = (u) => planOverrides[u.id] ?? u.plan;
const publicUser = (u) => ({ id: u.id, login: u.login, name: u.name, plan: planOf(u) });

// Litsenziya kodlari: faqat SHA-256 xeshlari saqlanadi (src/data/licenses.json, sayt bilan umumiy).
const LICENSES = JSON.parse(readFileSync(resolve(ROOT, '..', 'src', 'data', 'licenses.json'), 'utf8'));
const normalizeCode = (code) => String(code ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');

async function verifyPassword(password, stored) {
  const [algo, saltHex, keyHex] = String(stored).split('$');
  if (algo !== 'scrypt' || !saltHex || !keyHex) return false;
  const expected = Buffer.from(keyHex, 'hex');
  const actual = await scrypt(password, Buffer.from(saltHex, 'hex'), expected.length, { N: 16384, r: 8, p: 1 });
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

// Login mavjud bo‘lmasa ham bir xil vaqt sarflash uchun (login borligini taxmin qilib bo‘lmasin).
const DUMMY_HASH = users[0]?.passwordHash ?? 'scrypt$00$00';

// ---------- token ----------
const b64url = (buf) => Buffer.from(buf).toString('base64url');
const sign = (data) => createHmac('sha256', SECRET).update(data).digest('base64url');

function issueToken(user) {
  const payload = b64url(JSON.stringify({ sub: user.id, exp: Date.now() + TOKEN_TTL_MS }));
  return `${payload}.${sign(payload)}`;
}

function readToken(token) {
  if (typeof token !== 'string') return null;
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return null;
  const expected = Buffer.from(sign(payload));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (typeof data.exp !== 'number' || data.exp < Date.now()) return null;
    return users.find((u) => u.id === data.sub) ?? null;
  } catch {
    return null;
  }
}

// ---------- oddiy cheklov: bir IP’dan 1 daqiqada 10 tadan ortiq urinish yo‘q (litsenziya uchun) ----------
const attempts = new Map();
function tooManyAttempts(ip) {
  const now = Date.now();
  const list = (attempts.get(ip) ?? []).filter((t) => now - t < 60_000);
  list.push(now);
  attempts.set(ip, list);
  return list.length > 10;
}

// ---------- login’ni bosqichma-bosqich bloklash (src/auth/lockout.ts bilan bir xil qoida) ----------
// Ketma-ket 5 ta xato → blok: 5 daqiqa → 1 soat → 1 kun → 1 hafta → 1 oy → butunlay.
// Holat IP bo‘yicha server/.data/lockouts.json da saqlanadi (server qayta ishga tushsa ham yo‘qolmaydi).
// Blokni qo‘lda ochish: npm run unlock  (yoki npm run unlock -- <ip>) — server ishlab turganda ham.
const MAX_FAILS = 5;
const MIN = 60_000;
const LOCK_STEPS = [5 * MIN, 60 * MIN, 24 * 60 * MIN, 7 * 24 * 60 * MIN, 30 * 24 * 60 * MIN, Infinity];
const LOCK_FILE = join(ROOT, '.data', 'lockouts.json');
let lockouts = {};
let lockMtime = -1;
// Fayl tashqaridan o‘zgarsa (npm run unlock), server uni qayta o‘qiydi — qayta ishga tushirish shart emas.
function syncLockouts() {
  let m = 0;
  try {
    m = statSync(LOCK_FILE).mtimeMs;
  } catch {
    m = 0;
  }
  if (m === lockMtime) return;
  lockMtime = m;
  try {
    lockouts = m ? JSON.parse(readFileSync(LOCK_FILE, 'utf8')) : {};
  } catch {
    lockouts = {};
  }
}
function saveLockouts() {
  mkdirSync(join(ROOT, '.data'), { recursive: true });
  writeFileSync(LOCK_FILE, JSON.stringify(lockouts, null, 2));
  lockMtime = statSync(LOCK_FILE).mtimeMs;
}
const lockStateOf = (ip) => {
  syncLockouts();
  return lockouts[ip] ?? { fails: 0, level: 0, until: 0, forever: false };
};
function lockInfo(s, now = Date.now()) {
  if (s.forever) return { locked: true, forever: true, until: null };
  if (s.until > now) return { locked: true, forever: false, until: s.until };
  return { locked: false, attemptsLeft: MAX_FAILS - s.fails };
}
function registerFailure(ip) {
  const now = Date.now();
  const s = lockStateOf(ip);
  if (lockInfo(s, now).locked) return lockInfo(s, now);
  const fails = s.fails + 1;
  if (fails < MAX_FAILS) {
    lockouts[ip] = { ...s, fails, until: 0 };
  } else {
    const step = LOCK_STEPS[Math.min(s.level, LOCK_STEPS.length - 1)];
    const forever = step === Infinity;
    lockouts[ip] = { fails: 0, level: s.level + 1, until: forever ? 0 : now + step, forever };
    console.warn(`[lockout] ${ip}: ${forever ? 'butunlay' : `${Math.round(step / MIN)} daqiqaga`} bloklandi (${s.level + 1}-marta)`);
  }
  saveLockouts();
  return lockInfo(lockouts[ip], now);
}
function clearFailures(ip) {
  if (lockouts[ip]) {
    delete lockouts[ip];
    saveLockouts();
  }
}
const lockedBody = (info) => ({ error: 'locked', forever: info.forever, until: info.until });

// ---------- HTTP yordamchilari ----------
function send(res, status, body, headers = {}) {
  const isJson = body !== undefined && typeof body !== 'string' && !Buffer.isBuffer(body);
  res.writeHead(status, {
    'Cache-Control': 'no-store',
    ...(isJson ? { 'Content-Type': 'application/json; charset=utf-8' } : {}),
    ...headers,
  });
  res.end(isJson ? JSON.stringify(body) : body);
}

function readJson(req, limit = 10_000) {
  return new Promise((resolveBody, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > limit) {
        reject(new Error('too-large'));
        req.destroy();
      } else chunks.push(c);
    });
    req.on('end', () => {
      try {
        resolveBody(chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {});
      } catch {
        reject(new Error('bad-json'));
      }
    });
    req.on('error', reject);
  });
}

const bearer = (req) => (req.headers.authorization ?? '').replace(/^Bearer\s+/i, '') || null;

// ---------- API ----------
async function handleApi(req, res, path) {
  if (path === '/api/health' && req.method === 'GET') return send(res, 200, { ok: true });

  if (path === '/api/auth/login' && req.method === 'POST') {
    const ip = req.socket.remoteAddress ?? 'unknown';
    const before = lockInfo(lockStateOf(ip));
    if (before.locked) return send(res, 423, lockedBody(before));
    let body;
    try {
      body = await readJson(req);
    } catch {
      return send(res, 400, { error: 'bad-request' });
    }
    const login = typeof body.login === 'string' ? body.login.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    if (!login || !password) return send(res, 400, { error: 'missing-fields' });
    const user = users.find((u) => u.login === login);
    const ok = await verifyPassword(password, user?.passwordHash ?? DUMMY_HASH);
    if (!user || !ok) {
      const info = registerFailure(ip);
      return info.locked ? send(res, 423, lockedBody(info)) : send(res, 401, { error: 'invalid-credentials', attemptsLeft: info.attemptsLeft });
    }
    clearFailures(ip);
    // Demo: litsenziya bilan yoqilgan tarif faqat shu kirish davomida amal qiladi —
    // qayta kirganda foydalanuvchining asl tarifi qaytadi.
    if (user.id in planOverrides) {
      delete planOverrides[user.id];
      savePlans();
    }
    return send(res, 200, { token: issueToken(user), user: publicUser(user) });
  }

  if (path === '/api/auth/lock' && req.method === 'GET') {
    return send(res, 200, lockInfo(lockStateOf(req.socket.remoteAddress ?? 'unknown')));
  }

  if (path === '/api/auth/me' && req.method === 'GET') {
    const user = readToken(bearer(req));
    return user ? send(res, 200, { user: publicUser(user) }) : send(res, 401, { error: 'unauthorized' });
  }

  if (path === '/api/auth/logout' && req.method === 'POST') return send(res, 204);

  if ((path === '/api/license/activate' || path === '/api/license/reset') && req.method === 'POST') {
    const user = readToken(bearer(req));
    if (!user) return send(res, 401, { error: 'unauthorized' });
    if (path === '/api/license/reset') {
      planOverrides[user.id] = 'free';
      savePlans();
      return send(res, 200, { user: publicUser(user) });
    }
    const ip = req.socket.remoteAddress ?? 'unknown';
    if (tooManyAttempts(`lic:${ip}`)) return send(res, 429, { error: 'too-many-attempts' });
    let body;
    try {
      body = await readJson(req);
    } catch {
      return send(res, 400, { error: 'bad-request' });
    }
    const code = normalizeCode(body.code);
    if (!/^KADR(PRO|STD)[A-Z0-9]{8}$/.test(code)) return send(res, 400, { error: 'format' });
    const hash = createHash('sha256').update(code).digest('hex');
    const lic = LICENSES.find((l) => l.hash === hash);
    if (!lic) return send(res, 404, { error: 'invalid' });
    if (planOf(user) === lic.plan) return send(res, 409, { error: 'already', user: publicUser(user) });
    planOverrides[user.id] = lic.plan;
    savePlans();
    return send(res, 200, { user: publicUser(user) });
  }

  return send(res, 404, { error: 'not-found' });
}

// ---------- statik fayllar (dist/) ----------
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.woff2': 'font/woff2',
  '.json': 'application/json',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.mp3': 'audio/mpeg',
};

const COMPRESSIBLE = new Set(['.html', '.js', '.css', '.json', '.svg', '.txt', '.mjs']);
const gzCache = new Map();

async function serveStatic(req, res, path) {
  if (!existsSync(DIST)) return send(res, 404, 'dist/ topilmadi. Avval: npm run build', { 'Content-Type': 'text/plain; charset=utf-8' });
  let decoded;
  try {
    decoded = decodeURIComponent(path);
  } catch {
    return send(res, 400, 'Bad request', { 'Content-Type': 'text/plain; charset=utf-8' });
  }
  const safe = normalize(decoded).replace(/^(\.\.[/\\])+/, '');
  let file = join(DIST, safe);
  if (!file.startsWith(DIST)) return send(res, 403, 'Forbidden');
  try {
    if ((await stat(file)).isDirectory()) file = join(file, 'index.html');
  } catch {
    file = join(DIST, 'index.html');
  }
  try {
    const info = await stat(file);
    const type = MIME[extname(file)] ?? 'application/octet-stream';
    const immutable = file.includes(`${join(DIST, 'assets')}`);
    const cache = immutable ? 'public, max-age=31536000, immutable' : 'no-cache';
    // Video surish (seek) uchun Range so‘rovlari: "bytes=start-end".
    const range = req.headers.range?.match(/^bytes=(\d*)-(\d*)$/);
    if (range) {
      let start = range[1] ? Number(range[1]) : info.size - Number(range[2]);
      let end = range[1] && range[2] ? Number(range[2]) : info.size - 1;
      if (!range[1]) end = info.size - 1;
      start = Math.max(0, start);
      end = Math.min(end, info.size - 1);
      if (start > end || start >= info.size) {
        res.writeHead(416, { 'Content-Range': `bytes */${info.size}` });
        return res.end();
      }
      res.writeHead(206, {
        'Content-Type': type,
        'Content-Length': end - start + 1,
        'Content-Range': `bytes ${start}-${end}/${info.size}`,
        'Accept-Ranges': 'bytes',
        'Cache-Control': cache,
      });
      if (req.method === 'HEAD') return res.end();
      return createReadStream(file, { start, end }).pipe(res);
    }
    // Matnli fayllar (HTML, JS, CSS, JSON, SVG) gzip bilan siqilib, xotirada saqlanadi:
    // har so‘rovda diskdan o‘qish va qayta siqish shart emas (yuklama testida aniqlangan yaxshilanish).
    if (COMPRESSIBLE.has(extname(file)) && /\bgzip\b/.test(req.headers['accept-encoding'] ?? '')) {
      const key = `${file}:${info.mtimeMs}`;
      let gz = gzCache.get(key);
      if (!gz) {
        gz = gzipSync(await readFile(file), { level: 9 });
        gzCache.set(key, gz);
      }
      res.writeHead(200, { 'Content-Type': type, 'Content-Encoding': 'gzip', 'Content-Length': gz.length, Vary: 'Accept-Encoding', 'Cache-Control': cache });
      return res.end(req.method === 'HEAD' ? undefined : gz);
    }
    res.writeHead(200, { 'Content-Type': type, 'Content-Length': info.size, 'Accept-Ranges': 'bytes', 'Cache-Control': cache });
    if (req.method === 'HEAD') return res.end();
    createReadStream(file).pipe(res);
  } catch {
    send(res, 404, 'Not found');
  }
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', 'http://localhost');
  try {
    if (url.pathname.startsWith('/api/')) await handleApi(req, res, url.pathname);
    else if (req.method === 'GET' || req.method === 'HEAD') await serveStatic(req, res, url.pathname);
    else send(res, 405, { error: 'method-not-allowed' });
  } catch (err) {
    console.error(err);
    if (!res.headersSent) send(res, 500, { error: 'server-error' });
  }
});

server.listen(PORT, () => {
  console.log(`Kadr backend: http://localhost:${PORT}  (API: /api/auth/login)`);
});

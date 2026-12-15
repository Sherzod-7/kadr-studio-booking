// Kadr — kichik backend (qo‘shimcha kutubxonalarsiz, faqat Node.js).
//   • POST /api/auth/login   { login, password } → { token, user }
//   • GET  /api/auth/me      Authorization: Bearer <token> → { user }
//   • POST /api/auth/logout  → 204
//   • GET  /api/health       → { ok: true }
// Production rejimida (npm start) dist/ papkasidagi tayyor saytni ham shu server beradi.
//
// Parollar server/users.json faylida scrypt xeshi ko‘rinishida saqlanadi (ochiq parol yo‘q).
// Token — HMAC-SHA256 bilan imzolangan qisqa JSON (JWT’ga o‘xshash), 7 kun amal qiladi.
import { createServer } from 'node:http';
import { createHmac, randomBytes, scrypt as scryptCb, timingSafeEqual } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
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
const publicUser = (u) => ({ id: u.id, login: u.login, name: u.name, plan: u.plan });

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

// ---------- oddiy cheklov: bir IP’dan 1 daqiqada 10 tadan ortiq urinish yo‘q ----------
const attempts = new Map();
function tooManyAttempts(ip) {
  const now = Date.now();
  const list = (attempts.get(ip) ?? []).filter((t) => now - t < 60_000);
  list.push(now);
  attempts.set(ip, list);
  return list.length > 10;
}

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
    if (tooManyAttempts(ip)) return send(res, 429, { error: 'too-many-attempts' });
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
    if (!user || !ok) return send(res, 401, { error: 'invalid-credentials' });
    return send(res, 200, { token: issueToken(user), user: publicUser(user) });
  }

  if (path === '/api/auth/me' && req.method === 'GET') {
    const user = readToken(bearer(req));
    return user ? send(res, 200, { user: publicUser(user) }) : send(res, 401, { error: 'unauthorized' });
  }

  if (path === '/api/auth/logout' && req.method === 'POST') return send(res, 204);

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
  '.woff2': 'font/woff2',
  '.json': 'application/json',
  '.ico': 'image/x-icon',
};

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
    const data = await readFile(file);
    const immutable = file.includes(`${join(DIST, 'assets')}`);
    res.writeHead(200, {
      'Content-Type': MIME[extname(file)] ?? 'application/octet-stream',
      'Cache-Control': immutable ? 'public, max-age=31536000, immutable' : 'no-cache',
    });
    res.end(data);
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

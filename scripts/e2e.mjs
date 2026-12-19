// Brauzerdagi tekshiruvlar: node scripts/e2e.mjs [URL]
// Oldin: npm run build && npm start (backend + tayyor sayt → http://localhost:8787/).
// Kompyuterda Google Chrome o‘rnatilgan bo‘lishi kerak.
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
// Windows’da ham to‘g‘ri yo‘l (URL.pathname “/C:/…” beradi).
const UNLOCK = fileURLToPath(new URL('../server/unlock.mjs', import.meta.url));
import { mkdir } from 'node:fs/promises';

const BASE = process.argv[2] ?? 'http://localhost:8787/';
const SHOTS = process.env.SHOTS ?? '/tmp/kadr-shots';
await mkdir(SHOTS, { recursive: true });

const results = [];
const check = (name, ok, extra = '') => {
  results.push({ name, ok });
  console.log(`${ok ? '✓' : '✗'} ${name}${extra ? ` — ${extra}` : ''}`);
};

const browser = await chromium.launch({ channel: 'chrome', headless: true, executablePath: process.env.CHROME_PATH });
const errors = [];

async function newPage(width, height, extra = {}) {
  const { withIntro: _withIntro, ...ctxExtra } = extra;
  const ctx = await browser.newContext({ locale: 'uz-UZ', timezoneId: 'Asia/Tashkent', viewport: { width, height }, ...ctxExtra });
  // SFX’ni sanash uchun: har bir chalingan tovush window.__sfx ni oshiradi.
  await ctx.addInitScript(() => {
    const orig = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...a) {
      window.__sfx = (window.__sfx ?? 0) + 1;
      (window.__sfxDur ??= []).push(Math.round((this.buffer?.duration ?? 0) * 10) / 10);
      return orig.apply(this, a);
    };
  });
  // Intro videosi faqat birinchi kirishda chiqadi; testlarda uni o‘tkazib yuboramiz (intro testidan tashqari).
  if (!extra.withIntro) await ctx.addInitScript(() => sessionStorage.setItem('kadr.intro.seen.v1', '1'));
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => m.type() === 'error' && !m.text().includes('Failed to load resource') && errors.push(m.text()));
  return { ctx, page };
}

async function login(page, user = 'sherzod', pass = 'Kadr2026!') {
  await page.goto(BASE);
  await page.fill('#login-name', user);
  await page.fill('#login-pass', pass);
  await page.click('button[type=submit]');
  await page.waitForSelector('.hero');
}

const noHScroll = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

// ---------- 1. Login ----------
{
  const { ctx, page } = await newPage(1366, 900);
  await page.goto(BASE);
  check('Kirmagan foydalanuvchiga login sahifasi', await page.isVisible('#login-name'));
  await page.fill('#login-name', 'sherzod');
  await page.fill('#login-pass', 'xato');
  await page.click('button[type=submit]');
  await page.waitForSelector('.inline-warning');
  check('Noto‘g‘ri parol rad etiladi', (await page.innerText('.inline-warning')).includes('noto‘g‘ri'));
  check('Qolgan urinishlar soni ko‘rsatiladi', (await page.innerText('.inline-warning')).includes('4 ta urinish'));
  check('Login sahifasida demo hisoblar yo‘q', (await page.locator('.login__demo').count()) === 0);
  await page.fill('#login-pass', 'Kadr2026!');
  await page.click('button[type=submit]');
  await page.waitForSelector('.hero');
  check('To‘g‘ri parol bilan katalog ochiladi', (await page.locator('.card').count()) === 12);
  check('Pro foydalanuvchida reklama yo‘q', (await page.locator('.ad-card').count()) === 0);
  await page.reload();
  await page.waitForSelector('.hero');
  check('Sahifa yangilansa ham sessiya saqlanadi', true);
  await page.screenshot({ path: `${SHOTS}/catalog.png` });
  await ctx.close();
}

// ---------- 2. Hudud (xarita yonidagi tugmalar) va sozlamalar ----------
{
  const { ctx, page } = await newPage(1366, 900);
  await login(page, 'mehmon', 'mehmon123');
  check('Bepul tarifda reklama kartasi bor', (await page.locator('.ad-card').count()) === 1);
  check('Bepul tarifda menyuda AI Agent yo‘q', (await page.locator('.nav-link[href="#/ai-agent"]').count()) === 0);
  // Kursor effekti: tugma bosilganda dumaloq to‘lqin paydo bo‘ladi.
  await page.click('.district-btn:has-text("Olmazor")');
  check('Bosilganda dumaloq to‘lqin', (await page.locator('.pfx__ripple').count()) > 0);
  await page.mouse.move(400, 300);
  await page.waitForTimeout(150);
  check('Kursor ortidan halqa ergashadi', await page.evaluate(() => document.querySelector('.pfx__ring')?.classList.contains('is-on') ?? false));
  // Profil: avatar tanlash va menyuda ko‘rinishi.
  await page.click('a.user-chip');
  await page.waitForSelector('.profile__card');
  check('Profil: login va tarif', (await page.innerText('.profile__login')).includes('mehmon') && (await page.innerText('.plan-badge')).length > 0);
  await page.click('.avatar-opt[aria-label$="fox"]');
  await page.waitForTimeout(200);
  check('Profil: avatar menyuda ko‘rinadi', (await page.getAttribute('.user-chip__avatar img', 'src'))?.includes('fox') ?? false);
  await page.goto(BASE);
  await page.waitForSelector('.district-btn');
  await page.click('.district-btn:has-text("Chilonzor")');
  check('Chilonzor tanlansa 1 ta studiya', (await page.locator('.card').count()) === 1 && page.url().includes('hudud=chilonzor'));
  await page.click('.district-btn:has-text("Butun")');
  await page.click('button[aria-label="Sozlamalar"]');
  await page.click('.seg__item:has-text("English")');
  await page.click('.seg__item:has-text("Night")');
  await page.click('.season-opt--winter');
  check('Til, rejim va fasl o‘zgaradi', await page.evaluate(() => {
    const r = document.documentElement;
    return r.lang === 'en' && r.dataset.theme === 'dark' && r.dataset.season === 'winter';
  }));
  check('Qishda qor (canvas) bor', (await page.locator('canvas.scene__particles--winter').count()) === 1);
  await page.click('.season-opt--summer');
  check('Yozda zarrachalar yo‘q', (await page.locator('canvas.scene__particles').count()) === 0);
  // SFX: tovushlar chalinadi va sozlamada o‘chiriladi.
  const sfxCount = () => page.evaluate(() => window.__sfx ?? 0);
  await page.waitForTimeout(400);
  const s0 = await sfxCount();
  await page.click('.season-opt--autumn');
  await page.waitForTimeout(500);
  check('SFX: tanlashda tovush chalinadi', (await sfxCount()) > s0, `${s0} → ${await sfxCount()}`);
  await page.click('.switch:has-text("SFX")');
  check('SFX: sozlamada o‘chiriladi', await page.evaluate(() => JSON.parse(localStorage.getItem('kadr.settings.v1')).sound === false));
  const s1 = await sfxCount();
  await page.click('.season-opt--summer');
  await page.waitForTimeout(400);
  check('SFX: o‘chirilganda tovush yo‘q', (await sfxCount()) === s1);
  await page.keyboard.press('Escape');
  check('Ingliz tilidagi sarlavha', (await page.innerText('h1')).includes('perfect studio'));
  await ctx.close();
}

// ---------- 2b. Sahifalar orasida panellar oqib o‘tadi (View Transitions) ----------
{
  const { ctx, page } = await newPage(1280, 800);
  await login(page);
  await page.evaluate(() => {
    window.__vt = [];
    const orig = document.startViewTransition.bind(document);
    document.startViewTransition = (cb) => {
      const t = orig(cb);
      t.ready.then(() => {
        window.__vt.push(document.getAnimations().map((a) => a.effect?.pseudoElement || '').filter((x) => x.startsWith('::view-transition-group(')));
      });
      return t;
    };
  });
  await page.click('.card__link >> nth=0');
  await page.waitForSelector('#bron');
  await page.waitForFunction(() => !document.documentElement.classList.contains('vt-run'), null, { timeout: 5000 });
  const groups = await page.evaluate(() => window.__vt[0] || []);
  check('Morf: katalog → studiya o‘tishi animatsiyali', groups.length > 0, groups.join(' '));
  check('Morf: karta rasmi galereyaga uchadi', groups.some((g) => g.includes('m-studio-')));
  const left = await page.evaluate(() => ({ el: [...document.querySelectorAll('[style*="view-transition"]')].map((e) => e.className + ':' + e.getAttribute('style')), vt: document.documentElement.classList.contains('vt-run') }));
  check('Morf: tugagach nomlar tozalanadi', left.el.length === 0 && !left.vt, JSON.stringify(left));
  check('Morf: yangi sahifa ishlaydi (slot bosiladi)', await page.locator('.slot').first().isVisible());
  // Effektlar o‘chiq bo‘lsa — animatsiyasiz oddiy almashish
  await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('kadr.settings.v1') || '{}'); s.effects = false; localStorage.setItem('kadr.settings.v1', JSON.stringify(s)); });
  await page.reload();
  await page.evaluate(() => { window.__n = 0; const o = document.startViewTransition.bind(document); document.startViewTransition = (cb) => { window.__n++; return o(cb); }; });
  await page.click('a[href="#/obunalar"]');
  await page.waitForTimeout(500);
  check('Morf: “Effektlar” o‘chiq bo‘lsa ishlamaydi', (await page.evaluate(() => window.__n)) === 0);
  await ctx.close();
}

// ---------- 3. Bron: rad etish → taklif → to‘lov (karta) → chek ----------
{
  const { ctx, page } = await newPage(1366, 900);
  await login(page);
  await page.goto(`${BASE}#/bronlarim`);
  await page.click('button:has-text("Demo holatini tiklash")');
  await page.goto(`${BASE}#/studiya/yorug-loft`);
  await page.waitForSelector('#bron');
  await page.click('.date-chip:has-text("Ertaga")');
  await page.click('.slot:has-text("14:00")');
  await page.click('.seg__item:has-text("2 soat")');
  await page.click('#bron button:has-text("Bron qilish")');
  await page.waitForSelector('.result--conflict');
  check('14:00–16:00 rad etiladi (15:00–16:00 band)', (await page.innerText('.result--conflict')).includes('15:00–16:00'));
  await page.click('.suggestion >> nth=0');
  await page.click('#bron button:has-text("Bron qilish")');
  await page.waitForSelector('dialog[open] .co-form');
  await page.click('dialog[open] button[type=submit]');
  check('Bo‘sh forma o‘tkazilmaydi', (await page.locator('.input-field__error').count()) === 3);
  await page.fill('#co-firstName', 'Sherzod');
  await page.fill('#co-lastName', 'Karimov');
  await page.type('#co-phone', '901234567');
  check('Telefon niqobi', (await page.inputValue('#co-phone')) === '+998 (90) 123-45-67');
  await page.click('dialog[open] button[type=submit]');
  await page.waitForSelector('.pay-methods');
  check('3 xil to‘lov usuli', (await page.locator('.pay-method').count()) === 3);
  await page.locator('input[autocomplete=cc-number]').type('8600123412345678');
  await page.locator('input[autocomplete=cc-exp]').type('1230');
  await page.click('.pay-btn');
  await page.waitForSelector('.receipt', { timeout: 10_000 });
  await page.waitForTimeout(600);
  check('SFX: chek chiqqanda chek tovushi', await page.evaluate(() => (window.__sfxDur ?? []).some((d) => d >= 1.7)), JSON.stringify(await page.evaluate(() => window.__sfxDur)));
  const total = await page.innerText('.receipt__total');
  check('Chek: Pro 10% chegirma bilan 324 000 so‘m', total.replace(/\s/g, '').includes('324000'));
  check('Chekda QR kod bor', (await page.locator('.qr svg').count()) === 1);
  await page.screenshot({ path: `${SHOTS}/receipt.png`, fullPage: true });

  // Click orqali
  await page.goto(`${BASE}#/studiya/neon-box`);
  await page.waitForSelector('#bron');
  await page.click('.date-chip >> nth=2');
  await page.click('.slot.slot--free >> nth=0');
  await page.click('#bron button:has-text("Bron qilish")');
  await page.waitForSelector('dialog[open] .co-form');
  check('Mijoz ma’lumotlari eslab qolinadi', (await page.inputValue('#co-firstName')) === 'Sherzod');
  await page.click('dialog[open] button[type=submit]');
  await page.click('.pay-method--click');
  await page.click('button:has-text("SMS kod yuborish")');
  await page.locator('#click-code').type('123456');
  await page.click('.pay-btn');
  await page.waitForSelector('.receipt', { timeout: 10_000 });
  check('Click orqali to‘lov', (await page.innerText('.receipt')).includes('Click'));

  // Google Pay
  await page.goto(`${BASE}#/studiya/sado-podkast`);
  await page.waitForSelector('#bron');
  await page.click('.date-chip >> nth=3');
  await page.click('.slot.slot--free >> nth=1');
  await page.click('#bron button:has-text("Bron qilish")');
  await page.waitForSelector('dialog[open] .co-form');
  await page.click('dialog[open] button[type=submit]');
  await page.click('.pay-method--gpay');
  await page.click('.gpay-btn');
  await page.click('.gpay-sheet .pay-btn');
  await page.waitForSelector('.receipt', { timeout: 10_000 });
  check('Google Pay orqali to‘lov', (await page.innerText('.receipt')).includes('Google Pay'));

  await page.goto(`${BASE}#/bronlarim`);
  await page.waitForSelector('.booking-item');
  check('Bronlarimda 3 ta to‘langan bron', (await page.locator('.paid-chip').count()) === 3);
  await page.click('button:has-text("Demo holatini tiklash")');
  await ctx.close();
}

// ---------- 4. AI Agent (Pro) ----------
{
  const { ctx, page } = await newPage(1366, 900);
  await login(page);
  check('Pro tarifda menyuda AI Agent bor', (await page.locator('.nav-link[href="#/ai-agent"]').count()) === 1);
  await page.goto(`${BASE}#/ai-agent`);
  await page.waitForSelector('.preset-btn');
  check('AI Agent: 6 ta tayyor savol', (await page.locator('.preset-btn').count()) === 6);
  await page.click('.preset-btn >> nth=1');
  await page.waitForSelector('.msg__bubble--typing', { timeout: 3000 });
  check('AI Agent: “yozmoqda…” ko‘rinadi', (await page.innerText('.chat__status')).includes('yozmoqda'));
  await page.waitForSelector('.msg--bot .msg__links', { timeout: 15_000 });
  const ans = await page.locator('.msg--bot .msg__bubble').last().innerText();
  check('AI Agent: bo‘sh vaqt javobi (jonli ma’lumot)', ans.includes('16:00–18:00') || ans.includes('bo‘sh'), ans.slice(0, 60).replace(/\n/g, ' '));
  const BOT = '.msg--bot .msg__bubble:not(.msg__bubble--typing)';
  const chat = async (text) => {
    const n = await page.locator(BOT).count();
    await page.fill('.chat__input input', text);
    await page.press('.chat__input input', 'Enter');
    await page.waitForFunction(
      ([sel, k]) => document.querySelectorAll(sel).length > k && !document.querySelector('.is-streaming') && !document.querySelector('.msg__bubble--typing'),
      [BOT, n],
      { timeout: 15_000 },
    );
    return page.locator(BOT).last().innerText();
  };
  check('AI Agent: “Salom” → yordam taklifi', (await chat('Salom')) === 'Salom! Sizga qanday yordam bera olaman?');
  check('AI Agent: “qalesan” → javob', (await chat('qalesan')).includes('Sizga qanday yordam bera olaman?'));
  check('AI Agent: tuman bo‘yicha qidiruv', (await chat('Sergelida studiya bormi?')).includes('Katta Pavilyon'));
  check('AI Agent: ruscha savolga ruscha javob', /[а-я]/.test(await chat('Сколько стоит Neon Box?')));
  check('AI Agent: tushunmagan savolga misollar', (await chat('asdf qwerty')).includes('Masalan'));
  await page.screenshot({ path: `${SHOTS}/agent.png` });
  await ctx.close();
  const { ctx: c2, page: p2 } = await newPage(1366, 900);
  await login(p2, 'mehmon', 'mehmon123');
  await p2.goto(`${BASE}#/ai-agent`);
  await p2.waitForSelector('.agent-locked');
  check('AI Agent: bepul tarifda yopiq', (await p2.locator('.preset-btn').count()) === 0);
  await c2.close();
}

// ---------- 5. Litsenziya bilan obunani faollashtirish va yo‘riqnoma ----------
{
  const { ctx, page } = await newPage(1366, 900);
  await login(page, 'mehmon', 'mehmon123');
  await page.goto(`${BASE}#/obunalar`);
  await page.waitForSelector('#license-code');
  // Avvalgi ishga tushirishdan qolgan tarifni tozalash.
  if (await page.isVisible('button:has-text("Bepul tarifga qaytish")')) await page.click('button:has-text("Bepul tarifga qaytish")');
  await page.type('#license-code', 'kadr std aaaa bbbb');
  check('Litsenziya: kod KADR-STD-AAAA-BBBB ko‘rinishiga keladi', (await page.inputValue('#license-code')) === 'KADR-STD-AAAA-BBBB');
  await page.click('.license__form button[type=submit]');
  await page.waitForSelector('#license-err');
  check('Litsenziya: noto‘g‘ri kod rad etiladi', (await page.innerText('#license-err')).includes('topilmadi'));
  // Haqiqiy kod repoda saqlanmaydi: LICENSE_CODE=KADR-STD-... npm run e2e
  if (process.env.LICENSE_CODE) {
    await page.fill('#license-code', '');
    await page.type('#license-code', process.env.LICENSE_CODE);
    await page.click('.license__form button[type=submit]');
    await page.waitForSelector('.toast');
    check('Litsenziya: tarif faollashdi', /STD|PRO/.test(await page.innerText('.user-chip')));
    await page.click('button:has-text("Bepul tarifga qaytish")');
    await page.waitForTimeout(400);
    check('Litsenziya: bepul tarifga qaytish', !/STD|PRO/.test(await page.innerText('.user-chip')));
    // Qayta faollashtirib, chiqib-kiramiz: tarif o‘chishi kerak (demo — faqat joriy kirish uchun).
    await page.fill('#license-code', '');
    await page.type('#license-code', process.env.LICENSE_CODE);
    await page.click('.license__form button[type=submit]');
    await page.waitForFunction(() => /STD|PRO/.test(document.querySelector('.user-chip')?.textContent ?? ''));
    await page.click('button[aria-label="Chiqish"]');
    await login(page, 'mehmon', 'mehmon123');
    check('Litsenziya: qayta kirganda tarif nofaol', !/STD|PRO/.test(await page.innerText('.user-chip')));
  }
  // Server tomoni: faollashtirilgan tarif keyingi login’da qaytariladi.
  {
    const api = (path, body, token) =>
      page.evaluate(
        async ([path, body, token]) => {
          const r = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify(body) });
          return r.json();
        },
        [path, body, token],
      );
    const first = await api('api/auth/login', { login: 'sherzod', password: 'Kadr2026!' });
    await api('api/license/reset', {}, first.token);
    const second = await api('api/auth/login', { login: 'sherzod', password: 'Kadr2026!' });
    check('Qayta kirganda asl tarif qaytadi (sherzod → pro)', second.user?.plan === 'pro', second.user?.plan);
  }
  await page.goto(`${BASE}#/yoriqnoma`);
  await page.waitForSelector('.yt-player video');
  check('Yo‘riqnoma: pleylistda 7 ta video', (await page.locator('.chapter').count()) === 7);
  const dur = await page.$eval('.yt-player video', (v) =>
    new Promise((res) => (v.readyState >= 1 ? res(v.duration) : v.addEventListener('loadedmetadata', () => res(v.duration), { once: true }))),
  );
  check('Yo‘riqnoma: 1-video yuklanadi (davomiylik > 30 s)', dur > 30, String(dur));
  await page.click('.chapter >> nth=2');
  const toV3 = await page
    .waitForFunction(() => document.querySelector('.guide__title')?.textContent?.startsWith('3-dars'), null, { timeout: 5000 })
    .then(() => true, () => false);
  check('Yo‘riqnoma: pleylistdan 3-videoga o‘tish', toV3);
  check('Yo‘riqnoma: Drive havolasi', (await page.getAttribute('a.yt-pill[href*="drive.google.com"]', 'href')).includes('/file/d/'));
  await page.$eval('.yt-player video', (v) =>
    new Promise((res) => (v.readyState >= 1 ? res() : v.addEventListener('loadedmetadata', () => res(), { once: true }))).then(() => {
      v.muted = true;
      v.currentTime = v.duration - 0.3;
      return v.play();
    }),
  ).catch(() => undefined);
  await page.waitForFunction(() => location.hash.includes('v=4'), null, { timeout: 8000 }).catch(() => undefined);
  check('Yo‘riqnoma: video tugagach keyingisi ochiladi', (await page.evaluate(() => location.hash)).includes('v=4'));
  await ctx.close();
}

// ---------- 6. Telefon kengligi ----------
for (const [w, h] of [[360, 740], [390, 844]]) {
  const { ctx, page } = await newPage(w, h, { isMobile: true, hasTouch: true });
  await login(page);
  check(`${w}px: katalogda gorizontal skroll yo‘q`, await noHScroll(page));
  await page.goto(`${BASE}#/studiya/kadr-sahna`);
  await page.waitForSelector('#bron');
  check(`${w}px: studiya sahifasida gorizontal skroll yo‘q`, await noHScroll(page));
  await page.goto(`${BASE}#/obunalar`);
  await page.waitForSelector('.plan');
  check(`${w}px: obunalarda gorizontal skroll yo‘q`, await noHScroll(page));
  await page.goto(`${BASE}#/ai-agent`);
  await page.waitForSelector('.chat');
  check(`${w}px: AI Agent’da gorizontal skroll yo‘q`, await noHScroll(page));
  await page.screenshot({ path: `${SHOTS}/agent-${w}.png` });
  await page.goto(`${BASE}#/yoriqnoma`);
  await page.waitForSelector('.yt-player');
  check(`${w}px: yo‘riqnomada gorizontal skroll yo‘q`, await noHScroll(page));
  await ctx.close();
}

// ---------- Intro (2.5D, CSS): kompyuter va telefonda to‘xtamay oxirigacha ----------
for (const [w, h, season] of [[1280, 720, 'spring'], [390, 844, 'winter']]) {
  const { ctx, page } = await newPage(w, h, { withIntro: true });
  await ctx.addInitScript((se) => {
    const s = JSON.parse(localStorage.getItem('kadr.settings.v1') || '{}');
    localStorage.setItem('kadr.settings.v1', JSON.stringify({ ...s, season: se }));
  }, season);
  await page.goto(BASE);
  check(`Intro ${w}px: tanlangan fasl (${season})`, (await page.getAttribute('.intro', 'data-season')) === season);
  const started = await page.waitForSelector('.intro.is-playing', { timeout: 6000 }).then(() => true, () => false);
  await page.waitForTimeout(2500);
  const mid = await page.evaluate(() => document.querySelector('.intro')?.className ?? '');
  check(`Intro ${w}px: boshlanadi va 2,5 soniyada ham davom etmoqda`, started && mid.includes('is-playing') && !mid.includes('is-leaving'), mid);
  await page.waitForFunction(() => !document.querySelector('.intro'), null, { timeout: 8000 });
  check(`Intro ${w}px: tugagach sayt ochiladi`, await page.isVisible('#login-name'));
  await ctx.close();
}

// ---------- 7. 5 ta xatodan keyin blok ----------
{
  execFileSync(process.execPath, [UNLOCK]);
  const { ctx, page } = await newPage(1280, 800);
  await page.goto(BASE);
  await page.fill('#login-name', 'sherzod');
  for (let i = 0; i < 5; i++) {
    await page.fill('#login-pass', `xato-${i}`);
    await page.click('button[type=submit]');
    await page.waitForFunction((n) => document.querySelector('.login__lock') || document.querySelector('.inline-warning')?.textContent?.includes(`${n} ta`), 4 - i);
  }
  check('Blok: 5 ta xatodan keyin kirish bloklandi', await page.isVisible('.login__lock'));
  check('Blok: qolgan vaqt 5 daqiqa atrofida', /[45]:\d\d/.test(await page.innerText('.login__lock-left')));
  check('Blok: tugma o‘chirilgan', await page.isDisabled('button[type=submit]'));
  await page.reload();
  await page.waitForSelector('.login__lock');
  await page.fill('#login-pass', 'Kadr2026!');
  check('Blok: sahifa yangilansa ham saqlanadi, to‘g‘ri parol ham o‘tmaydi', await page.isDisabled('button[type=submit]'));
  const r = await page.evaluate(() => fetch('api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ login: 'sherzod', password: 'Kadr2026!' }) }).then((x) => x.status));
  check('Blok: API ham 423 qaytaradi', r === 423, String(r));
  execFileSync(process.execPath, [UNLOCK]);
  await page.reload();
  await page.waitForTimeout(500);
  check('Blok: npm run unlock dan keyin ochiladi', !(await page.isVisible('.login__lock')));
  await ctx.close();
}

await browser.close();
check('Konsolda xato yo‘q', errors.length === 0, errors.slice(0, 3).join(' | '));
const failed = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - failed}/${results.length} tekshiruv o‘tdi. Skrinshotlar: ${SHOTS}`);
process.exit(failed ? 1 : 0);

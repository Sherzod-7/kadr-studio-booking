# Kadr — foto va video studiyalarni bron qilish (demo)

[![CI](https://github.com/Sherzod-7/kadr-studio-booking/actions/workflows/ci.yml/badge.svg?branch=redesign-liquid-glass)](https://github.com/Sherzod-7/kadr-studio-booking/actions/workflows/ci.yml)
[![CD](https://github.com/Sherzod-7/kadr-studio-booking/actions/workflows/cd.yml/badge.svg?branch=redesign-liquid-glass)](https://github.com/Sherzod-7/kadr-studio-booking/actions/workflows/cd.yml)

**Loyiha kodi: P05** · SWE25-102-A · Zinatdinov Sherzod · Sayt: <https://sherzod-7.github.io/kadr-studio-booking/>
· Hujjatlar va diagrammalar: [`docs/`](docs/README.md)

Toshkentdagi foto, video va podkast studiyalarini soatbay bron qilish sayti: login, fasl manzarasi
ustidagi “liquid glass” dizayn, Toshkent xaritasi, demo to‘lov (Click, bank kartasi, Google Pay) va QR kodli elektron chek.

**Texnologiyalar:** React 19 + TypeScript + Vite, oddiy CSS. Xarita — Leaflet (CARTO/OpenStreetMap plitkalari),
QR — `qrcode`. Backend — qo‘shimcha kutubxonasiz Node.js (`server/index.mjs`).

## Ishga tushirish

Node.js 20+ kerak.

```bash
npm install
npm run dev        # backend (8787) + sayt → http://localhost:5173
```

Production:

```bash
npm run build      # dist/ papkasiga
npm start          # backend + tayyor sayt bitta serverda → http://localhost:8787
```

## Kirish (login)

| Login     | Parol       | Tarif                         |
| --------- | ----------- | ----------------------------- |
| `sherzod` | `Kadr2026!` | Pro — 10% chegirma, reklamasiz |
| `mehmon`  | `mehmon123` | Bepul — reklama ko‘rsatiladi   |

- Parollar `server/users.json` da **scrypt xeshi** ko‘rinishida saqlanadi (ochiq parol yo‘q).
  Yangi foydalanuvchi qo‘shish uchun xeshni shunday olish mumkin:
  `node -e "const c=require('crypto');const s=c.randomBytes(16);console.log('scrypt\$'+s.toString('hex')+'\$'+c.scryptSync('PAROL',s,64,{N:16384,r:8,p:1}).toString('hex'))"`
- Server HMAC bilan imzolangan token beradi (7 kun). Imzo kaliti `KADR_SECRET` muhit o‘zgaruvchisidan yoki
  avtomatik yaratilgan `server/.data/secret` faylidan olinadi (git’ga tushmaydi).
- **Xato urinishlarda blok.** Login yoki parol ketma-ket 5 marta xato kiritilsa, kirish bloklanadi. Har keyingi blok uzunroq:
  **5 daqiqa → 1 soat → 1 kun → 1 hafta → 1 oy → butunlay**. Blok tugagach yana 5 ta urinish beriladi;
  to‘g‘ri kirish hisobni nolga qaytaradi. Kirish sahifasida qolgan urinishlar soni va blok tugashiga qolgan vaqt ko‘rinadi.
  - Backend bilan: IP bo‘yicha hisoblanadi, `server/.data/lockouts.json` da saqlanadi (server qayta ishga tushsa ham yo‘qolmaydi).
    Blokni qo‘lda ochish: `npm run unlock` (hammasini) yoki `npm run unlock -- <ip>`.
  - Backend’siz (GitHub Pages): blok brauzerda saqlanadi. Statik saytda buni to‘liq himoya deb bo‘lmaydi:
    brauzer ma’lumotlarini tozalab, blokni chetlab o‘tish mumkin.
- Sayt backend’siz statik hostingda ochilsa (masalan, GitHub Pages), xuddi shu hisoblar brauzerda tekshiriladi
  va “Server ishlamayapti — demo rejimida kirildi” degan xabar chiqadi.

## Imkoniyatlar

- **Sozlamalar** (yuqoridagi ⚙): til — o‘zbek, ingliz, rus; sayt rejimi — kunduzgi/tungi; fasl — bahor, yoz, kuz, qish.
  Fasl tanlanganda orqa fon manzarasi almashadi va effekt chiqadi: qishda **qor yog‘adi**, kuzda **sariq barglar to‘kiladi**,
  bahorda **pushti sakura gulbarglari** uchadi, yozda oddiy. Aksent rang ham faslga moslashadi. Effektlarni o‘chirish mumkin.
- **Profil** (`#/profil`, yuqoridagi ism/avatar tugmasi): login, obuna va chegirma, bronlar soni, avatar tanlash —
  Higgsfield’da yaratilgan 7 ta estetik avatar (`public/media/avatars/`), tanlov brauzerda saqlanadi va menyuda ko‘rinadi.
- **Sahifalar orasida oqib o‘tuvchi panellar** (`src/fx/pageMorph.ts`, View Transitions API): boshqa sahifaga o‘tilganda
  shisha panellar yo‘qolmaydi — har biri yangi sahifadagi joyiga suzib boradi, o‘lchami va shakli o‘zgaradi.
  Studiya kartasining rasmi galereyaga, bron qatori chekka “uchadi”. Brauzer qo‘llamasa, “Effektlar” o‘chiq yoki
  tizimda harakat kamaytirilgan bo‘lsa — oddiy almashish.
- **AI Agent menyusi faqat Pro obunada** ko‘rinadi: Bepul va Standard tarifda yo‘q, Pro faollashganda paydo bo‘ladi.
- **Kursor effektlari**: har bir tugma/havola bosilganda bosilgan joydan dumaloq to‘lqin, kompyuterda kursor ortidan
  silliq ergashuvchi halqa (tugma ustida kattalashadi, bosilganda siqiladi). Kod: `src/fx/pointer.ts`.
- **Intro har faslda**: foydalanuvchi tanlagan fasl saqlanadi va intro o‘sha faslda chiqadi (bahor — sakura, yoz —
  quyosh zarralari, kuz — sariq barglar, qish — qor). Videosiz 2.5D CSS animatsiya, qotmaydi.
- **Tovushlar (SFX)**: tugma bosilganda “klik”, tanlashda (chip, sana, vaqt, fasl, tuman) “pop”, to‘lov/obuna/kirish
  muvaffaqiyatida va AI Agent javobida bildirishnoma tovushi, to‘lovdan keyin chek chiqqanda — alohida “chek” tovushi. Sozlamalarda “Tovushlar” bilan o‘chiriladi.
  Fayllar: `public/media/sfx/` (qisqartirilgan, mono MP3), kod: `src/sfx/sfx.ts` (Web Audio API).
- **Liquid glass** panellar va **bounce** (overshoot) animatsiyalar; `prefers-reduced-motion` yoqilsa harakat o‘chadi.
- **12 ta studiya** 10 ta tumanda: 5 fotostudiya (tabiiy yorug‘lik, siklorama, oilaviy/bolalar, retro, taom va mahsulot),
  4 videostudiya (xromakey, RGB/neon, 300 m² pavilyon, ochiq tom-terasa), 3 podkast studiyasi. Suratlar Higgsfield’da yaratilgan.
- **Toshkent xaritasi**: 12 tuman belgisi (ichida studiyalar soni). Tuman bosilsa — tanlanadi, xarita yaqinlashadi
  va o‘sha hududdagi studiyalar ko‘rsatiladi. Xarita yonida xuddi shu tanlov tugmalar ko‘rinishida ham bor (klaviatura uchun).
- **AI Agent (Pro)**: tepada 6 ta tayyor savol va pastda **erkin chat**. Kadr AI salomlashishga (“Salom”, “Assalomu alaykum”,
  “Qalesan”, “Привет”…) “Salom! Sizga qanday yordam bera olaman?” deb javob beradi va mijozlar ko‘p so‘raydigan savollarni
  taniydi: narx, eng arzon/eng katta studiya, maqsad bo‘yicha tavsiya (portret, to‘y, bolalar, klip, reklama, podkast, mahsulot,
  taom, reels…), tuman bo‘yicha qidiruv, bugun/ertaga bo‘sh vaqt (jonli hisob), bron qilish, bekor qilish, pul qaytarish,
  to‘lov usullari, chegirma, ish vaqti, bron davomiyligi, jihozlar, sig‘im, avtoturargoh, kechikish, uy hayvonlari va h.k.
  Lotin, kirill (o‘zbek/rus) va ingliz yozuvini tushunadi, javobni yozilgan tilda beradi. Bu demo: haqiqiy AI emas —
  kalit so‘zlar va oldindan tayyorlangan javoblar (`src/data/agentChat.ts`, testlar — `agentChat.test.ts`).
- **Bron → to‘lov → chek**: “Bron qilish” → ism, familiya, telefon → “Keyingisi” → to‘lov usuli:
  1. **Click** — telefon raqam va SMS kod (demo: istalgan 6 raqam);
  2. **Bank kartasi** — 16 raqam va amal qilish muddati (OO/YY), karta turi (Uzcard, Humo, Visa, Mastercard) aniqlanadi;
  3. **Google Pay** — to‘lov oynasi.
  To‘lovdan keyin **elektron chek**: chek raqami, tranzaksiya ID, chegirma, jami summa va **QR kod**. Chekni chop etish mumkin.
  To‘lov **demo**: pul yechilmaydi, karta ma’lumotlari hech qayerga yuborilmaydi (bronga faqat oxirgi 4 raqam yoziladi).
- **Obunalar**: Standard (reklamasiz, har xaridga 5% chegirma) va Pro (reklamasiz, 10% chegirma, AI yordamchi).
  Obunani sotib olish o‘chirilgan — faqat namoyish. Chegirma hisob tarifiga qarab avtomatik qo‘llanadi.

## Obunani litsenziya kodi bilan faollashtirish

**Obunalar** bo‘limida litsenziya kodini kiritib “Faollashtirish” bosiladi: Standard (5% chegirma, reklamasiz)
yoki Pro (10% chegirma, reklamasiz, AI Agent) darhol yoqiladi. Demo uchun “Bepul tarifga qaytish” tugmasi ham bor.

**Demo cheklovi:** faollashtirilgan tarif faqat joriy kirish davomida amal qiladi (sahifani yangilasa ham saqlanadi).
Chiqib, qayta kirilganda foydalanuvchining asl tarifi qaytadi: `mehmon` — Bepul, `sherzod` — Pro.

- Kod ko‘rinishi: `KADR-PRO-XXXX-XXXX` yoki `KADR-STD-XXXX-XXXX` (katta-kichik harf va chiziqchalar muhim emas).
- Repoda kodlarning o‘zi emas, faqat SHA-256 xeshlari saqlanadi: `src/data/licenses.json`.
  Backend ham, backend’siz statik sayt ham shu ro‘yxat bo‘yicha tekshiradi.
- Faollashtirilgan tarif backend’da `server/.data/plans.json` da, statik saytda esa brauzerda saqlanadi.
- Yangi kod yaratish: `npm run license -- pro 3` (yoki `standard`) — kodlar ekranga chiqadi, xeshlari ro‘yxatga qo‘shiladi.

## Yo‘riqnoma (video)

**Yo‘riqnoma** bo‘limi YouTube’dagi video sahifasiga o‘xshaydi: o‘z pleyerimiz (qizil progress chizig‘i, ovoz, tezlik,
to‘liq ekran, YouTube tugmalari k/j/l/f/m), sarlavha, kanal qatori, “Yoqdi”/“Ulashish”, tavsif va o‘ngda **7 ta videolik pleylist**.
Joriy video URL’da (`#/yoriqnoma?v=3`); video tugasa, keyingisi o‘zi ochiladi.

| # | Dars | Davomiyligi |
|---|------|-------------|
| 1 | Hisobga kirish va sozlamalar | 0:39 |
| 2 | Studiya va hududni tanlash | 0:40 |
| 3 | Vaqtni band qilish | 0:40 |
| 4 | To‘lov qilish | 0:35 |
| 5 | Elektron chek va “Bronlarim” | 0:31 |
| 6 | Obunani faollashtirish | 0:32 |
| 7 | AI Agent | 0:27 |

- Ovoz: **ElevenLabs** (o‘zbekcha, “Akmal” ovozi, `eleven_v4`), ekranda subtitr bor.
- Videolar saytda: `public/media/guide/01.mp4 … 07.mp4` (+ muqova `0N.jpg`, pleylist rasmi `0N-sm.jpg`).
- Asl nusxalar Google Drive’da: <https://drive.google.com/drive/folders/1k8PoGR_gDXMhzX7jbIA9JsLvufVDaHFY>
  (har bir video sahifasida “Google Drive’da ochish” tugmasi bor). Ro‘yxat — `src/data/guide.ts`.

Videolarni qayta yig‘ish (`scripts/guide-video/`): `capture.py` — sayt skrinshotlari, `script.json` — matn,
ovoz fayllari `audio/kadr-ovoz-N.mp3` ga qo‘yiladi, so‘ng `python3 render_frames.py && python3 compose.py`
(ffmpeg, OpenCV, Playwright kerak) → `out/kadr-yoriqnoma-N.mp4`.

## Suratlar

Studiya suratlari va to‘rt fasl manzarasi **Higgsfield**’da (GPT Image) yaratilgan; ro‘yxat — `scripts/higgsfield-images.json`.
Ular WebP’ga siqilib `public/media/` da turibdi (fon: 1280/1920/2560 px, studiya: 480/800/1200 px) —
brauzer ekran kengligiga mosini `srcset` orqali tanlaydi. Manifest: `src/data/media.generated.ts`.

```bash
npm run images                     # suratlarni Higgsfield CDN’idan qayta yuklab, siqish
npm run images -- --from <papka>   # oldindan yuklangan kadr-<nom>.webp fayllaridan
npm run images -- --remote         # siqmasdan, to‘g‘ridan-to‘g‘ri CDN havolalari bilan
```

Surat yuklanmasa, loyiha ichidagi chizma (`public/studios/`) ko‘rsatiladi.

### CI/CD (GitHub Actions)

- **CI** (`.github/workflows/ci.yml`) — har bir push va PR: `npm ci` → `npm test` → `npm run build` → brauzer testlari
  (`npm start` + `npm run e2e`). Birorta qadam xato bersa, ish to‘xtaydi; reliz paketi (`dist/`) faqat muvaffaqiyatda saqlanadi.
- **CD** (`.github/workflows/cd.yml`) — `redesign-liquid-glass` ga push yoki `release/**` tarmog‘i: test darvozasi →
  gh-pages ga nashr → saytdagi `version.txt` bo‘yicha smoke test. Test o‘tmasa, nashr bajarilmaydi.
- **Rollback**: `git push origin <eski-commit>:refs/heads/release/rollback-<sha>` — CD o‘sha versiyani qayta nashr qiladi.
  Batafsil: [`docs/README.md`](docs/README.md).

### Tekshiruvlar

```bash
npm test           # bron qoidasi va to‘lov formasi birlik testlari (Vitest)
npm run build && npm start   # keyin boshqa oynada:
npm run e2e        # brauzerdagi tekshiruvlar (Google Chrome kerak): login, xarita, sozlamalar, 3 xil to‘lov, chek, mobil
```

## Bron holatlarini sinash (universitet namoyishi uchun)

Demo uchun **“Yorug‘ Loft”** studiyasida **ertangi kunga 15:00–16:00 oldindan band qilingan**
(sana har doim bugungi kunga nisbatan hisoblanadi). 14:00 bo‘sh ko‘rinadi.

Ikkala holat bir-biriga ta’sir qilmasligi uchun har biridan oldin boshlang‘ich holatga qayting:
**Bronlarim → “Demo holatini tiklash”** (yoki brauzerning maxfiy oynasini oching).

### 1-holat — bron tasdiqlanadi

1. `mehmon` / `mehmon123` bilan kiring (chegirmasiz — narxlar quyidagidek chiqadi). Bosh sahifada **Yorug‘ Loft** kartasini bosing.
2. Telefonda **“Vaqt tanlash”** tugmasini bosing (kompyuterda panel o‘ngda turadi).
3. Sana: **Ertaga**. Vaqtlar ichida **14:00 — “Bo‘sh”**, **15:00 — “✕ Band”** ekanini ko‘ring.
4. **14:00** ni, davomiylik **1 soat** ni tanlang. Xulosa: `14:00–15:00 · 180 000 so‘m`.
5. **“Bron qilish”** → ism, familiya, telefon → **“Keyingisi”** → to‘lov usulini tanlab to‘lang → **elektron chek** (QR kod bilan).
6. **“Bronlarimga o‘tish”** → bron ro‘yxatda. Sahifani yangilang (F5) — bron joyida qoladi.

### 2-holat — bron rad etiladi va bo‘sh vaqt taklif qilinadi

1. **Bronlarim → “Demo holatini tiklash”** ni bosing (1-holatdan keyin 14:00 band bo‘lib qolgan).
2. **Yorug‘ Loft** → sana **Ertaga** → **14:00** → davomiylik **2 soat**. Xulosa: `14:00–16:00 · 360 000 so‘m`.
3. **“Bron qilish”** → qizil xabar: *“Bron rad etildi: bu vaqt band. Siz tanlagan 14:00–16:00 vaqti band oraliq bilan kesishadi: 15:00–16:00 allaqachon bron qilingan.”*
4. Pastda 2 soatlik eng yaqin bo‘sh vaqtlar: **13:00–15:00 (Eng yaqin)** va **16:00–18:00**.
5. **13:00–15:00** ni bosing → studiya, sana (Ertaga) va davomiylik (2 soat) saqlanadi, faqat boshlanish vaqti o‘zgaradi.
6. **“Bron qilish”** → ma’lumotlar va to‘lov → chek.

### Qo‘shimcha holatlar

- **Kesishmaydigan vaqt:** ertaga 16:00 dan 1 soat → tasdiqlanadi (15:00–16:00 bilan faqat chegarada tutashadi).
- **Boshqa studiya:** “Oq Siklorama”da ertaga 14:00–16:00 band, lekin bu “Yorug‘ Loft”ga xalaqit bermaydi.
- **Yopilish vaqti:** Yorug‘ Loft 21:00 da yopiladi. Indinga 20:00 dan 3 soat tanlansa, ogohlantirish chiqadi va tugma bloklanadi.
- **O‘tgan vaqt:** bugungi o‘tib ketgan soatlar “O‘tgan” deb belgilanadi va tanlanmaydi.

## Bron qoidasi

`src/booking/rules.ts` — UI’ga bog‘liq bo‘lmagan sof funksiyalar:

- oraliqlar yarim ochiq `[boshlanish, tugash)`: `14:00–16:00` va `16:00–17:00` kesishmaydi;
- bir studiyada bir sanada oraliqlar kesishsa — rad etiladi (`status: 'conflict'`), boshqa studiyalar hisobga olinmaydi;
- o‘tgan vaqt, ochilishdan oldin, yopilishdan keyin tugaydigan bron va 1/2/3 soatdan boshqa davomiylik qabul qilinmaydi;
- rad etilganda shu kunning o‘zida, shu davomiylikdagi eng yaqin bo‘sh vaqt va qarama-qarshi tomondagi eng yaqin variant taklif qilinadi.

## Tuzilma

```
server/
  index.mjs                 backend: login API + dist/ ni berish
  users.json                demo foydalanuvchilar (scrypt xesh)
src/
  auth/auth.ts              login holati (backend + statik hosting uchun zaxira)
  i18n/                     uz / en / ru matnlar va formatlash
  settings/store.ts         til, rejim, fasl sozlamalari
  data/
    studios.ts              studiyalar (3 tilda), tumanlar va koordinatalar
    media.generated.ts      Higgsfield suratlari manifesti (npm run images)
    agentAnswers.ts         AI Agent: tayyor savollar va javoblar
    agentChat.ts            AI Agent: erkin chat (niyatni aniqlash + javoblar)
    demoBookings.ts         boshqa mijozlarning namunaviy bronlari
    images.generated.ts     zaxira chizmalar manifesti
  booking/
    rules.ts                bron qoidasi (sof funksiyalar) + rules.test.ts
    messages.ts             qoida kodlari → o‘zbekcha xabarlar
    repository.ts           saqlash qatlami: BookingRepository interfeysi + localStorage
  components/               Header, StudioCard, Gallery, SettingsSheet, season/, map/, checkout/, booking/*, ui/
  pages/                    Login, Katalog, Studiya, Chek, Bronlarim, Obunalar
  lib/                      sana/narx formatlash, hash-router
  hooks/                    bronlar va joriy vaqt
scripts/
  higgsfield-images.json    Higgsfield’da yaratilgan suratlar ro‘yxati
  fetch-images.mjs          suratlarni yuklab olish va WebP’ga siqish (`npm run images`)
  scene-kit.mjs, scenes.mjs zaxira interyer chizmalari (SVG)
  generate-images.mjs       zaxira chizmalar → WebP
  dev.mjs                   backend + Vite’ni birga ishga tushirish
  e2e.mjs                   brauzerdagi tekshiruvlar
public/studios/             zaxira WebP chizmalar
```

### Backend ulash

UI faqat `bookingRepository` (`src/booking/repository.ts`) bilan ishlaydi. Backend tayyor bo‘lganda
`BookingRepository` interfeysini amalga oshiruvchi `HttpBookingRepository` yozish kifoya, masalan:

| Metod        | So‘rov                                        |
| ------------ | --------------------------------------------- |
| `getBusy`    | `GET /api/studios/:id/bookings?date=YYYY-MM-DD` |
| `listMine`   | `GET /api/me/bookings`                        |
| `create`     | `POST /api/bookings` → `BookingDecision`      |
| `cancel`     | `DELETE /api/bookings/:id`                    |

Server ham xuddi shu qoidani tekshirishi kerak (kesishish → `409` va takliflar). Studiyalar ro‘yxati
`src/data/studios.ts`dan API’ga ko‘chiriladi.

## Moslashuvchanlik va qulaylik

- 360 px telefonda gorizontal skroll yo‘q; katalog: telefonda 1, planshetda (≥700 px) 2, keng ekranda (≥1100 px) 3 ustun.
- Studiya sahifasi: ≥1024 px da galereya chapda, bron paneli o‘ngda (yopishqoq). Telefonda pastda “Vaqt tanlash” paneli.
- Barcha tanlovlar haqiqiy radio/select/tugmalar: sensorli ekran va klaviatura (Tab, o‘q tugmalari, Enter/Space) bilan ishlaydi.
- Vaqt holatlari rangdan tashqari matn va belgi bilan farqlanadi: “Bo‘sh”, “✓ Tanlandi”, “✕ Band”, “O‘tgan”.
- Harakat faqat qisqa CSS o‘tishlari; `prefers-reduced-motion` yoqilsa o‘chadi.

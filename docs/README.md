# Kadr — loyiha hujjatlari (P05)

Loyiha kodi: **P05** · SWE25-102-A · Zinatdinov Sherzod Marat o‘g‘li · DIK1305 “Dasturiy injiniringga kirish”

**Biznes qoidasi.** Bir studiya va bir sanada vaqt oraliqlari kesishsa, bron rad etiladi va eng yaqin bo‘sh vaqtlar
taklif qilinadi. Yonma-yon oraliqlar (14:00–15:00 va 15:00–16:00) kesishmaydi — qabul qilinadi.
Kod: [`src/booking/rules.ts`](../src/booking/rules.ts), testlar: [`src/booking/rules.test.ts`](../src/booking/rules.test.ts).

## Arxitektura (DIK1305 / A09)

| | |
|---|---|
| ![Arxitektura qiyosi](01-arxitektura-qiyosi.webp) | ![Komponentlar](02-komponentlar.webp) |
| ![Joylashtirish](03-joylashtirish.webp) | ![Ma’lumot oqimi](04-malumot-oqimi.webp) |

## Interfeys sxemalari (DIK1305 / A10)

| | |
|---|---|
| ![Kirish va katalog](05-wireframe-kirish-katalog.webp) | ![Bron va chek](06-wireframe-bron-chek.webp) |

## CI/CD (DIK1305 / A14)

GitHub Actions: [`.github/workflows/ci.yml`](../.github/workflows/ci.yml) va [`.github/workflows/cd.yml`](../.github/workflows/cd.yml).

```mermaid
flowchart LR
  A[Push yoki Pull Request] --> B[CI: npm ci]
  B --> C[Birlik testlari<br/>Vitest]
  C --> D[Yig‘ish<br/>tsc + Vite → dist/]
  D --> E[Brauzer testlari<br/>Playwright + Chrome]
  E --> F[Reliz paketi<br/>artifact dist-SHA]
  C -- xato --> X[[To‘xtaydi:<br/>reliz yo‘q]]
  D -- xato --> X
  E -- xato --> X

  G[redesign-liquid-glass ga push<br/>yoki release/** tarmog‘i] --> H[CD 1: test darvozasi<br/>testlar + build]
  H -- xato --> Y[[Nashr bajarilmaydi]]
  H --> I[CD 2: gh-pages ga nashr]
  I --> J[CD 3: smoke test<br/>version.txt = SHA]
  J --> K[GitHub Pages — sinov va namoyish muhiti]
```

**Reliz paketi** — `dist/` (CI va CD artefakt sifatida 30 kun saqlaydi).
**Sinov muhiti** — CI ichidagi lokal Node.js server (`npm start`, 8787-port) va GitHub Pages.
**Tasdiqlash nuqtasi** — `main`/`redesign-liquid-glass` ga faqat PR orqali birlashtirish va CD smoke testi;
saytda ishlayotgan versiya `version.txt` faylida ko‘rinadi.

### Avvalgi versiyaga qaytish (rollback)

```bash
# 1) qaytiladigan sinovdan o‘tgan commitni tanlang (Actions → CD tarixidan)
git push origin <commit>:refs/heads/release/rollback-<qisqa-sha>
# 2) CD shu commitni qayta sinaydi, nashr qiladi va saytdagi version.txt ni tekshiradi
# 3) muammo tuzatilgach, odatdagi push yangi versiyani yana nashr qiladi
```

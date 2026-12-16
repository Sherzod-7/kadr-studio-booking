// "AI Agent" uchun tayyor savollar va javoblar (demo — haqiqiy AI emas).
// Ba’zi javoblar jonli ma’lumotdan hisoblanadi: bo‘sh vaqtlar bron qoidasi orqali topiladi.
import { bookingRepository } from '../booking/repository';
import { findFreeSlots } from '../booking/rules';
import type { Formatters } from '../i18n';
import type { Lang } from '../i18n/strings';
import { addDays, toISODate } from '../lib/dates';
import { districtName, getStudio, studios } from './studios';

export interface AgentLink {
  label: string;
  href: string;
}
export interface AgentAnswer {
  text: string;
  links?: AgentLink[];
}
export interface AgentQuestion {
  id: string;
  question: Record<Lang, string>;
  answer: (f: Formatters) => Promise<AgentAnswer>;
}

const studioLink = (id: string): AgentLink => ({
  label: `${getStudio(id)?.name ?? id} →`,
  href: `#/studiya/${id}`,
});

const pick = <T,>(lang: Lang, v: Record<Lang, T>) => v[lang];

export const AGENT_QUESTIONS: AgentQuestion[] = [
  {
    id: 'portrait',
    question: {
      uz: 'Portret suratga olish uchun qaysi studiya yaxshi?',
      en: 'Which studio is best for a portrait shoot?',
      ru: 'Какая студия лучше для портретной съёмки?',
    },
    answer: async (f) => {
      const s = getStudio('yorug-loft')!;
      const alt = getStudio('siklorama')!;
      return {
        text: pick(f.lang, {
          uz: `Portret uchun **${s.name}** ni tavsiya qilaman. Katta derazalardan kun bo‘yi yumshoq tabiiy yorug‘lik tushadi — teri ohangi tabiiy chiqadi va ko‘p chiroq kerak bo‘lmaydi.\n\n• Narx: ${f.price(s.pricePerHour)} ${f.t('common.perHour')}\n• Manzil: ${districtName(s.districtId, f.lang)}, ${s.address.uz}\n• Ish vaqti: ${f.time(s.openHour * 60)}–${f.time(s.closeHour * 60)}\n\nAgar fon toza oq bo‘lishi kerak bo‘lsa (katalog, biznes portret), **${alt.name}** ham yaxshi variant — ${f.price(alt.pricePerHour)} ${f.t('common.perHour')}. Pro obunangiz bilan ikkalasiga ham 10% chegirma qo‘llanadi.`,
          en: `For portraits I recommend **${s.name}**. Huge windows give soft natural light all day — skin tones look natural and you need few lights.\n\n• Price: ${f.price(s.pricePerHour)} ${f.t('common.perHour')}\n• Address: ${districtName(s.districtId, f.lang)}, ${s.address.en}\n• Open: ${f.time(s.openHour * 60)}–${f.time(s.closeHour * 60)}\n\nIf you need a clean white background (catalogue, business portraits), **${alt.name}** is a great option too — ${f.price(alt.pricePerHour)} ${f.t('common.perHour')}. Your Pro plan gives 10% off both.`,
          ru: `Для портрета рекомендую **${s.name}**. Через большие окна весь день падает мягкий естественный свет — тон кожи получается натуральным, а приборов нужно немного.\n\n• Цена: ${f.price(s.pricePerHour)} ${f.t('common.perHour')}\n• Адрес: ${districtName(s.districtId, f.lang)}, ${s.address.ru}\n• Время работы: ${f.time(s.openHour * 60)}–${f.time(s.closeHour * 60)}\n\nЕсли нужен чистый белый фон (каталог, деловой портрет), отлично подойдёт и **${alt.name}** — ${f.price(alt.pricePerHour)} ${f.t('common.perHour')}. С подпиской Pro на обе действует скидка 10%.`,
        }),
        links: [studioLink('yorug-loft'), studioLink('siklorama')],
      };
    },
  },
  {
    id: 'free-tomorrow',
    question: {
      uz: 'Ertaga Yorug‘ Loft’da 2 soatlik bo‘sh vaqt bormi?',
      en: 'Is there a free 2-hour slot at Yorug‘ Loft tomorrow?',
      ru: 'Есть ли завтра в Yorug‘ Loft свободные 2 часа?',
    },
    answer: async (f) => {
      const s = getStudio('yorug-loft')!;
      const now = new Date();
      const date = addDays(toISODate(now), 1);
      const busy = await bookingRepository.getBusy(s.id, date);
      // Kunning bo‘sh oraliqlari (o‘tgan vaqt va bandlikdan tashqari), kamida 2 soatlik bo‘lganlari.
      const starts = findFreeSlots(s, date, 1, busy, now, 0, Infinity)
        .map((r) => r.start)
        .sort((a, b) => a - b);
      const windows: { start: number; end: number }[] = [];
      for (const st of starts) {
        const last = windows[windows.length - 1];
        if (last && last.end === st) last.end = st + 60;
        else windows.push({ start: st, end: st + 60 });
      }
      const free = windows.filter((w) => w.end - w.start >= 120);
      const busyText = busy.map((b) => f.range(b.start, b.end)).join(', ');
      const list = free.map((r) => `• ${f.range(r.start, r.end)}`).join('\n');
      const total = f.price(Math.round(s.pricePerHour * 2 * 0.9));
      return {
        text: free.length
          ? pick(f.lang, {
              uz: `Tekshirdim: ertaga (${f.dateLong(date)}) **${s.name}** da shu oraliqlar bo‘sh — ularning ichidan istalgan 2 soatni tanlashingiz mumkin:\n\n${list}\n\n${busyText ? `Band oraliqlar: ${busyText}.\n\n` : ''}2 soat Pro chegirmasi bilan **${total}** bo‘ladi. Studiya sahifasida vaqtni tanlab, darhol bron qilishingiz mumkin.`,
              en: `I checked: tomorrow (${f.dateLong(date)}) **${s.name}** is free in these windows — pick any 2 hours inside them:\n\n${list}\n\n${busyText ? `Booked: ${busyText}.\n\n` : ''}2 hours with your Pro discount comes to **${total}**. Pick a time on the studio page to book right away.`,
              ru: `Проверил: завтра (${f.dateLong(date)}) в **${s.name}** свободны эти окна — внутри можно выбрать любые 2 часа:\n\n${list}\n\n${busyText ? `Занято: ${busyText}.\n\n` : ''}2 часа со скидкой Pro — **${total}**. Выберите время на странице студии и бронируйте сразу.`,
            })
          : pick(f.lang, {
              uz: `Afsus, ertaga ${s.name} da 2 soatlik bo‘sh vaqt qolmagan. Boshqa kunni yoki 1 soatlik bronni ko‘rib chiqing.`,
              en: `Sorry, there’s no free 2-hour slot at ${s.name} tomorrow. Try another day or a 1-hour booking.`,
              ru: `К сожалению, завтра в ${s.name} нет свободных 2 часов. Попробуйте другой день или бронь на 1 час.`,
            }),
        links: [{ label: `${s.name} →`, href: `#/studiya/${s.id}?sana=${date}&soat=2` }],
      };
    },
  },
  {
    id: 'podcast-cheap',
    question: {
      uz: 'Podkast yozish uchun eng arzon studiya qaysi?',
      en: 'What’s the cheapest studio for recording a podcast?',
      ru: 'Какая самая недорогая студия для записи подкаста?',
    },
    answer: async (f) => {
      const pods = studios.filter((s) => s.type === 'podkast').sort((a, b) => a.pricePerHour - b.pricePerHour);
      const cheap = pods[0];
      const other = getStudio('suhbat-xonasi')!;
      const next = pods.find((p) => p.id !== cheap.id && p.id !== other.id);
      const lower = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);
      return {
        text: pick(f.lang, {
          uz: `Eng arzoni — **${cheap.name}**: ${f.price(cheap.pricePerHour)} ${f.t('common.perHour')} (Pro bilan ${f.price(Math.round(cheap.pricePerHour * 0.9))}). ${cheap.description.uz}${next ? `\n\nYana bir arzon variant — **${next.name}**: ${f.price(next.pricePerHour)} ${f.t('common.perHour')}, ${lower(next.highlight.uz)}.` : ''}\n\nAgar podkastni **video** bilan yozmoqchi bo‘lsangiz, **${other.name}** ga qarang: 4 ta kamera allaqachon o‘rnatilgan, ${f.price(other.pricePerHour)} ${f.t('common.perHour')}.`,
          en: `The cheapest is **${cheap.name}**: ${f.price(cheap.pricePerHour)} ${f.t('common.perHour')} (${f.price(Math.round(cheap.pricePerHour * 0.9))} with Pro). ${cheap.description.en}${next ? `\n\nAnother budget option — **${next.name}**: ${f.price(next.pricePerHour)} ${f.t('common.perHour')}, ${lower(next.highlight.en)}.` : ''}\n\nIf you want to record a **video** podcast, look at **${other.name}**: 4 cameras are already set up, ${f.price(other.pricePerHour)} ${f.t('common.perHour')}.`,
          ru: `Самая недорогая — **${cheap.name}**: ${f.price(cheap.pricePerHour)} ${f.t('common.perHour')} (с Pro — ${f.price(Math.round(cheap.pricePerHour * 0.9))}). ${cheap.description.ru}${next ? `\n\nЕщё недорогой вариант — **${next.name}**: ${f.price(next.pricePerHour)} ${f.t('common.perHour')}, ${lower(next.highlight.ru)}.` : ''}\n\nЕсли нужен **видео**подкаст, посмотрите **${other.name}**: 4 камеры уже установлены, ${f.price(other.pricePerHour)} ${f.t('common.perHour')}.`,
        }),
        links: [studioLink(cheap.id), ...(next ? [studioLink(next.id)] : []), studioLink(other.id)],
      };
    },
  },
  {
    id: 'commercial',
    question: {
      uz: 'Reklama roligi uchun qaysi studiya mos keladi?',
      en: 'Which studio suits a commercial video?',
      ru: 'Какая студия подойдёт для рекламного ролика?',
    },
    answer: async (f) => {
      const s = getStudio('kadr-sahna')!;
      const n = getStudio('neon-box')!;
      return {
        text: pick(f.lang, {
          uz: `Klassik reklama uchun **${s.name}** eng to‘g‘ri tanlov: 8×5 m xromakey (yashil fon), fermadagi LED projektorlar, telesuflyor va 3 monitorli boshqaruv xonasi bor. Fonni keyin istalgan joyga almashtirish mumkin.\n\n• ${f.price(s.pricePerHour)} ${f.t('common.perHour')}, 15 kishigacha\n\nAgar reklama yoshlarga mo‘ljallangan, kreativ yoki “reels” formatida bo‘lsa — **${n.name}**: RGB LED devor, neon halqa va tuman mashinasi, ${f.price(n.pricePerHour)} ${f.t('common.perHour')}.`,
          en: `For a classic commercial, **${s.name}** is the right pick: an 8×5 m chroma key (green screen), truss-mounted LED lights, a teleprompter and a 3-monitor control room. You can replace the background with anything in post.\n\n• ${f.price(s.pricePerHour)} ${f.t('common.perHour')}, up to 15 people\n\nIf the ad is youth-oriented, creative or in “reels” format — **${n.name}**: RGB LED wall, neon ring and fog machine, ${f.price(n.pricePerHour)} ${f.t('common.perHour')}.`,
          ru: `Для классической рекламы лучший выбор — **${s.name}**: хромакей 8×5 м, LED-прожекторы на фермах, телесуфлёр и аппаратная с 3 мониторами. Фон можно заменить на любой при монтаже.\n\n• ${f.price(s.pricePerHour)} ${f.t('common.perHour')}, до 15 человек\n\nЕсли реклама молодёжная, креативная или в формате reels — **${n.name}**: RGB LED-стена, неоновое кольцо и дым-машина, ${f.price(n.pricePerHour)} ${f.t('common.perHour')}.`,
        }),
        links: [studioLink(s.id), studioLink(n.id)],
      };
    },
  },
  {
    id: 'savings',
    question: {
      uz: 'Pro obuna bilan qancha tejayman?',
      en: 'How much do I save with Pro?',
      ru: 'Сколько я экономлю с подпиской Pro?',
    },
    answer: async (f) => {
      const ex = getStudio('kadr-sahna')!;
      const monthHours = 8;
      const full = ex.pricePerHour * monthHours;
      const saved = Math.round(full * 0.1);
      return {
        text: pick(f.lang, {
          uz: `Pro obunada har bir bronga avtomatik **10% chegirma** beriladi va reklama ko‘rsatilmaydi.\n\nMisol: oyiga ${ex.name} da ${monthHours} soat ishlasangiz — ${f.price(full)} o‘rniga ${f.price(full - saved)} to‘laysiz, ya’ni **${f.price(saved)}** tejaysiz. Pro narxi ${f.price(99_000)} / oy, demak oyiga taxminan ${Math.ceil(99_000 / (ex.pricePerHour * 0.1))} soatdan ko‘p bron qilsangiz, obuna o‘zini oqlaydi.`,
          en: `Pro gives an automatic **10% discount** on every booking, and no ads.\n\nExample: ${monthHours} hours a month at ${ex.name} — you pay ${f.price(full - saved)} instead of ${f.price(full)}, saving **${f.price(saved)}**. Pro costs ${f.price(99_000)} / month, so it pays for itself from about ${Math.ceil(99_000 / (ex.pricePerHour * 0.1))} booked hours a month.`,
          ru: `Pro даёт автоматическую **скидку 10%** на каждую бронь и отключает рекламу.\n\nПример: ${monthHours} часов в месяц в ${ex.name} — вы платите ${f.price(full - saved)} вместо ${f.price(full)}, экономия **${f.price(saved)}**. Pro стоит ${f.price(99_000)} / мес, значит окупается примерно с ${Math.ceil(99_000 / (ex.pricePerHour * 0.1))} часов брони в месяц.`,
        }),
        links: [{ label: `${f.t('nav.plans')} →`, href: '#/obunalar' }],
      };
    },
  },
  {
    id: 'payment',
    question: {
      uz: 'Qanday to‘lov usullari bor?',
      en: 'What payment methods are there?',
      ru: 'Какие есть способы оплаты?',
    },
    answer: async (f) => ({
      text: pick(f.lang, {
        uz: `Bronni uch xil usulda to‘lash mumkin:\n\n• **Click** — Click’ga ulangan telefon raqam va SMS kod orqali\n• **Bank kartasi** — Uzcard, Humo, Visa yoki Mastercard: 16 raqam va amal qilish muddati\n• **Google Pay** — saqlangan karta bilan bir bosishda\n\nTo‘lovdan so‘ng QR kodli elektron chek chiqadi, uni “Bronlarim” bo‘limidan istalgan vaqt ochish mumkin. (Bu demo: haqiqiy pul yechilmaydi.)`,
        en: `You can pay for a booking in three ways:\n\n• **Click** — with the phone number linked to Click and an SMS code\n• **Bank card** — Uzcard, Humo, Visa or Mastercard: 16 digits and the expiry date\n• **Google Pay** — one tap with a saved card\n\nAfter payment you get an e-receipt with a QR code; you can open it anytime from “My bookings”. (This is a demo: no real money is charged.)`,
        ru: `Оплатить бронь можно тремя способами:\n\n• **Click** — по номеру телефона, привязанному к Click, и SMS-коду\n• **Банковская карта** — Uzcard, Humo, Visa или Mastercard: 16 цифр и срок действия\n• **Google Pay** — в одно касание сохранённой картой\n\nПосле оплаты выдаётся электронный чек с QR-кодом, его можно открыть в «Мои брони». (Это демо: деньги не списываются.)`,
      }),
      links: [{ label: `${f.t('nav.bookings')} →`, href: '#/bronlarim' }],
    }),
  },
];

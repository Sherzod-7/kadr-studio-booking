// "Kadr AI" erkin chati (demo — haqiqiy AI emas).
// Mijoz yozgan matn kalit so‘zlar bo‘yicha tasniflanadi va oldindan tayyorlangan, lekin jonli ma’lumotdan
// (studiyalar, narxlar, bo‘sh vaqtlar) yig‘iladigan javob qaytariladi.
//
// Matn avval “normallashtiriladi”: kichik harf, tutuq belgilari olib tashlanadi, kirill → lotin
// (o‘zbekcha va ruscha), x→h, q→k, takroriy harflar bittaga (“salooom” → “salom”). Shu tufayli
// “Assalomu alaykum”, “Ассалому алайкум”, “salom”, “Привет”, “qalesan” bir xil tushuniladi.
import { bookingRepository } from '../booking/repository';
import { ALLOWED_DURATIONS, findFreeSlots } from '../booking/rules';
import { makeFormatters, type Formatters } from '../i18n';
import type { Lang, StringKey } from '../i18n/strings';
import { addDays, toISODate } from '../lib/dates';
import type { AgentAnswer, AgentLink } from './agentAnswers';
import { DISTRICTS, districtName, studios, type Studio, type StudioType } from './studios';

// ---------- normallashtirish ----------
const CYR: Record<string, string> = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'j', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n',
  о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'x', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'sh', ъ: '', ы: 'i', ь: '',
  э: 'e', ю: 'yu', я: 'ya', ў: 'o', қ: 'q', ғ: 'g', ҳ: 'h',
};

export function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[а-яёўқғҳ]/g, (ch) => CYR[ch] ?? ch)
    .replace(/[‘’ʻʼ`´'"«»“”]/g, '')
    .replace(/x/g, 'h')
    .replace(/q/g, 'k')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/([a-z])\1+/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Kalit so‘zlar ro‘yxatidan regex: so‘z boshidan mos kelishi kerak (“narh” → “narhi”, “narhlar”).
 * “=hi” — faqat butun so‘z sifatida.
 */
function words(list: string[]): RegExp {
  const parts = list.map((w) => {
    const exact = w.startsWith('=');
    const n = normalize(exact ? w.slice(1) : w).replace(/ /g, '\\s');
    return exact ? `(?:^|\\s)${n}(?=\\s|$)` : `(?:^|\\s)${n}`;
  });
  return new RegExp(parts.join('|'));
}

// ---------- tilni aniqlash ----------
const RU_HINT = words(['privet', 'zdravstv', 'zdrast', 'spasib', 'skolko', 'kakaya', 'kakoy', 'kak', 'gde', 'est li', 'mozhno', 'hochu', 'nuzhn', 'zavtra', 'segodnya', 'svobod', 'tsena', 'chto', 'pozhaluysta', 'dobriy', 'dobroe']);
const EN_HINT = words(['=hi', 'hello', 'hey', 'thank', 'how', 'what', 'where', 'which', 'price', 'cost', 'cheap', 'book', 'free', 'tomorrow', 'today', 'studio', 'please', 'can', 'is there', 'do you', 'bye', 'good']);
const UZ_HINT = words(['salom', 'asalom', 'rahmat', 'kancha', 'kanday', 'kaysi', 'kayerda', 'bormi', 'kerak', 'uchun', 'ertaga', 'bugun', 'narh', 'bosh', 'yahshi', 'mumkin', 'nima', 'kalay', 'kales', 'hakida', 'boladimi', 'kilsa', 'olmokchi', 'kilmokchi', 'menga', 'sizlar', 'studiyasi', 'tuman', 'joy']);

export function detectLang(message: string, fallback: Lang): Lang {
  const n = normalize(message);
  const cyr = /[а-яё]/i.test(message);
  const uzCyr = /[ўқғҳ]/i.test(message);
  if (cyr && !uzCyr && !UZ_HINT.test(n)) return 'ru';
  if (UZ_HINT.test(n)) return 'uz';
  if (!cyr && RU_HINT.test(n) && !EN_HINT.test(n)) return 'ru';
  if (!cyr && EN_HINT.test(n)) return 'en';
  return fallback;
}

// ---------- qismlar (entities) ----------
const STUDIO_ALIASES: Record<string, string[]> = {
  'yorug-loft': ['yorug loft', 'yorug', 'loft'],
  siklorama: ['siklorama', 'oq siklorama', 'tsiklorama', 'cyclorama'],
  'kadr-sahna': ['kadr sahna', 'sahna'],
  'neon-box': ['neon box', 'neon boks', 'neonbox'],
  'sado-podkast': ['sado'],
  'suhbat-xonasi': ['suhbat honasi', 'suhbat hona'],
  'bahor-studio': ['bahor'],
  'retro-xona': ['retro hona', 'retro'],
  'katta-pavilyon': ['katta pavilyon', 'pavilyon', 'pavilon'],
  'tam-studio': ['tam studio', 'tam studiya'],
  'ovoz-uyi': ['ovoz uyi'],
  'tom-terasa': ['tom terasa', 'terasa', 'terrasa'],
};
const STUDIO_RE = Object.entries(STUDIO_ALIASES).map(([id, list]) => ({ id, re: words(list) }));

const DISTRICT_ALIASES: Record<string, string[]> = {
  bektemir: ['bektemir'],
  chilonzor: ['chilonzor', 'chilanzar', 'chilonzar'],
  mirobod: ['mirobod', 'mirabad'],
  'mirzo-ulugbek': ['mirzo ulugbek', 'ulugbek', 'mirzo ulugbek'],
  olmazor: ['olmazor', 'almazar', 'olmazar'],
  sergeli: ['sergeli', 'sergili'],
  shayxontohur: ['shayhontohur', 'shayhantahur', 'shayhontoh'],
  uchtepa: ['uchtepa'],
  yakkasaroy: ['yakkasaroy', 'yakasaroy', 'yakkasaray', 'yakasaray'],
  yangihayot: ['yangihayot', 'yangi hayot', 'yangihayat'],
  yashnobod: ['yashnobod', 'yashnabad'],
  yunusobod: ['yunusobod', 'yunusabad', 'yunus obod'],
};
const DISTRICT_RE = Object.entries(DISTRICT_ALIASES).map(([id, list]) => ({ id, re: words(list) }));

const TYPE_RE: Record<StudioType, RegExp> = {
  foto: words(['foto', 'surat', 'rasm', 'photo', 'fotosesiya', 'fotostudiya']),
  video: words(['video', 'videostudiya', 'syomk', 'semk', 'film', 'kino', 'klip']),
  podkast: words(['podkast', 'podcast']),
};

/** Maqsad → mos studiyalar (eng moslari birinchi). */
const PURPOSES: { re: RegExp; ids: string[]; label: Record<Lang, string> }[] = [
  { re: words(['portret', 'portrait', 'portfolio', 'portfolyo']), ids: ['yorug-loft', 'siklorama', 'bahor-studio'], label: { uz: 'portret', en: 'portraits', ru: 'портрета' } },
  { re: words(['toy', 'nikoh', 'kelin', 'svadb', 'wedding', 'love story', 'lavstori', 'lav stori', 'sevgi', 'juftlik', 'para', 'romant']), ids: ['tom-terasa', 'retro-xona', 'yorug-loft'], label: { uz: 'to‘y va love story', en: 'weddings and love stories', ru: 'свадьбы и love story' } },
  { re: words(['oila', 'semya', 'semey', 'family', '=bola', 'bolam', 'bolalar', 'bolaga', 'bolajon', 'farzand', 'chakalok', 'goda', 'det', 'kids', 'baby', 'homilador', 'beremen', 'pregnan', 'tugilgan kun', 'den rojden', 'birthday']), ids: ['bahor-studio', 'yorug-loft'], label: { uz: 'oilaviy va bolalar suratlari', en: 'family and kids shoots', ru: 'семейной и детской съёмки' } },
  { re: words(['katalog', 'catalog', 'kiyim', 'moda', 'fashion', 'lukbuk', 'lookbook', 'odejd', 'brend', 'brand']), ids: ['siklorama', 'retro-xona', 'yorug-loft'], label: { uz: 'katalog va moda', en: 'catalogue and fashion', ru: 'каталога и моды' } },
  { re: words(['mahsulot', 'tovar', 'marketpleys', 'marketpleis', 'uzum', 'wildberries', 'vaildberis', 'predmet', 'product', 'dokon', 'magazin', 'shop', 'parfyum', 'kosmetik']), ids: ['tam-studio', 'siklorama'], label: { uz: 'mahsulot surati', en: 'product photos', ru: 'предметной съёмки' } },
  { re: words(['taom', 'ovkat', 'food', 'eda', 'menyu', 'menu', 'restoran', 'kafe', 'cafe', 'shirinlik', 'tort', 'desert']), ids: ['tam-studio'], label: { uz: 'taom surati', en: 'food photos', ru: 'фуд-съёмки' } },
  { re: words(['klip', 'music video', 'muzik', 'koshik', 'pesn', 'song', 'trek', 'track']), ids: ['neon-box', 'tom-terasa', 'kadr-sahna'], label: { uz: 'klip', en: 'music videos', ru: 'клипа' } },
  { re: words(['reklam', 'advert', 'commercial', 'rolik', 'kommerch']), ids: ['kadr-sahna', 'katta-pavilyon', 'neon-box'], label: { uz: 'reklama roligi', en: 'commercials', ru: 'рекламы' } },
  { re: words(['kino', 'film', 'serial', 'kiska metraj', 'korotkometr', 'short film']), ids: ['katta-pavilyon', 'kadr-sahna'], label: { uz: 'kino va serial', en: 'film and series', ru: 'кино и сериалов' } },
  { re: words(['mashina', 'avto', 'car', 'moshin']), ids: ['katta-pavilyon'], label: { uz: 'avtomobil bilan suratga olish', en: 'car shoots', ru: 'съёмки с автомобилем' } },
  { re: words(['rils', 'reels', 'tiktok', 'tik tok', 'instagram', 'insta', 'shorts', 'vlog', 'blog', 'youtube', 'yutub', 'kontent', 'content']), ids: ['neon-box', 'tom-terasa', 'suhbat-xonasi'], label: { uz: 'reels va blog kontenti', en: 'reels and blog content', ru: 'рилсов и блога' } },
  { re: words(['intervyu', 'interview', 'intervu']), ids: ['suhbat-xonasi', 'kadr-sahna'], label: { uz: 'intervyu', en: 'interviews', ru: 'интервью' } },
  { re: words(['podkast', 'podcast']), ids: ['suhbat-xonasi', 'sado-podkast', 'ovoz-uyi'], label: { uz: 'podkast', en: 'podcasts', ru: 'подкаста' } },
  { re: words(['ovoz', 'audio', 'audiokitob', 'audiokniga', 'audiobook', 'vokal', 'golos', 'ozvuch', 'voice', 'dublyaj', 'dubl']), ids: ['ovoz-uyi', 'sado-podkast'], label: { uz: 'ovoz yozish', en: 'voice recording', ru: 'записи голоса' } },
  { re: words(['hromakey', 'romakey', 'yashil fon', 'zelen', 'green screen', 'chroma']), ids: ['kadr-sahna'], label: { uz: 'xromakey', en: 'green screen', ru: 'хромакея' } },
  { re: words(['onlayn kurs', 'online kurs', 'kurs', 'vebinar', 'webinar', 'video dars', 'urok', 'lesson']), ids: ['kadr-sahna', 'suhbat-xonasi'], label: { uz: 'onlayn kurs va darslar', en: 'online courses', ru: 'онлайн-курсов' } },
  { re: words(['kun botish', 'zakat', 'sunset', 'tom', 'krish', 'rooftop', 'ochik havo', 'terasa', 'shahar manzara', 'vid na gorod']), ids: ['tom-terasa'], label: { uz: 'ochiq havoda, kun botishida suratga olish', en: 'rooftop and sunset shoots', ru: 'съёмки на крыше и на закате' } },
  { re: words(['retro', 'vintage', 'vintaj', 'eski uslub', 'sovet', 'sssr', '70', '80']), ids: ['retro-xona'], label: { uz: 'retro uslub', en: 'retro style', ru: 'ретро-стиля' } },
  { re: words(['neon', 'rgb', 'tutun', 'dim']), ids: ['neon-box'], label: { uz: 'neon va RGB yorug‘lik', en: 'neon and RGB light', ru: 'неона и RGB' } },
  { re: words(['biznes', 'business', 'delov', 'rezyume', 'resume', 'linkedin', 'hedshot', 'headshot']), ids: ['siklorama', 'yorug-loft'], label: { uz: 'biznes portret', en: 'business portraits', ru: 'делового портрета' } },
];

interface Entities {
  studio?: Studio;
  district?: string;
  type?: StudioType;
  purpose?: (typeof PURPOSES)[number];
  dayOffset?: number;
  people?: number;
  hours?: number;
}

function entities(n: string): Entities {
  const e: Entities = {};
  const sid = STUDIO_RE.find((x) => x.re.test(n))?.id;
  if (sid) e.studio = studios.find((s) => s.id === sid);
  e.district = DISTRICT_RE.find((x) => x.re.test(n))?.id;
  e.type = (Object.keys(TYPE_RE) as StudioType[]).find((t) => TYPE_RE[t].test(n));
  e.purpose = PURPOSES.find((p) => p.re.test(n));
  if (words(['indin', 'poslezavtra', 'day after tomorrow']).test(n)) e.dayOffset = 2;
  else if (words(['ertaga', 'ertangi', 'zavtra', 'tomorrow']).test(n)) e.dayOffset = 1;
  else if (words(['bugun', 'segodnya', 'today', 'hozir', 'seychas', 'now', 'kechkurun', 'kechga', 'tonight', 'vecherom']).test(n)) e.dayOffset = 0;
  const people = n.match(/(\d+)\s?(ta\s)?(kishi|odam|nafar|chelovek|people|person|persons|guests|mehmon)/);
  if (people) e.people = Number(people[1]);
  const hours = n.match(/(\d+)\s?(ta\s)?(soat|chas|hour)/);
  if (hours) e.hours = Number(hours[1]);
  return e;
}

// ---------- niyatlar (intents) ----------
const RE = {
  greet: words(['salom', 'asalom', 'asalomu', 'alaykum', 'aleykum', 'salam', 'privet', 'zdravstv', 'zdrast', 'dobriy den', 'dobriy vecher', 'dobroe utro', 'hello', '=hi', '=hey', '=hay', 'hayrli tong', 'hayrli kun', 'hayrli kech', 'good morning', 'good evening', 'good afternoon', 'kales', 'kalaysan', 'kalaysiz', 'kandaysiz', 'kandaysan', 'yahshimisiz', 'yahshimisan', 'yahshimi', 'ishlar kalay', 'nima gap', 'nma gap', 'how are you', 'kak dela', 'kak ti', 'kak vi', 'whats up', 'wassup', 'salomlar']),
  howAreYou: words(['kales', 'kalaysan', 'kalaysiz', 'kandaysiz', 'kandaysan', 'yahshimisiz', 'yahshimisan', 'ishlar kalay', 'nima gap', 'nma gap', 'how are you', 'kak dela', 'kak ti', 'kak vi', 'whats up']),
  salaam: words(['asalom', 'asalomu', 'alaykum', 'aleykum']),
  thanks: words(['rahmat', 'tashakur', 'spasib', 'blagodar', 'thank', '=thx', '=sps', '=tnx', 'barakala', '=zor', 'ajoyib', 'super', 'molodets', 'great', 'awesome', 'klas', 'zur']),
  bye: words(['hayr', 'korishguncha', 'sog boling', 'do svidan', '=poka', 'bye', 'goodbye', 'see you', 'hayrli tun', 'spokoyn', 'good night']),
  who: words(['kimsan', 'kimsiz', 'sen kim', 'siz kim', 'nima kila olasan', 'nima kilasan', 'nima kila olasiz', 'nimalar kila', 'nimaga kodir', 'kto ti', 'kto vi', 'chto ti umee', 'chto umee', 'who are you', 'what can you', 'what do you do', '=bot', 'robot', 'suniy intelekt', 'ii', 'yordam ber', 'yordam kerak', 'pomog', 'help']),
  price: words(['narh', 'kancha', 'necha pul', 'nechpul', 'nech pul', 'nechi pul', '=pul', '=pulga', 'som', 'tsena', 'skolko stoit', 'skolko', 'stoimost', 'price', 'cost', 'how much', 'tarif']),
  cheap: words(['arzon', 'deshev', 'cheap', 'budjet', 'byudjet', 'budget', 'tejam', 'ekonom']),
  expensive: words(['kimmat', 'eng kimmat', 'premium', 'lyuks', 'lux', 'dorog', 'expensive', 'eng katta', 'samiy bolsh', 'biggest', 'largest']),
  recommend: words(['tavsiya', 'maslahat', 'kaysi', 'kaysini', 'kerak', 'yahshi', '=mos', 'mos keladi', 'sovet', 'posovet', 'podskaj', 'recommend', 'suggest', 'best', 'which', 'nujna', 'nujen', 'nujno', 'hochu', 'want', 'need', 'izlayap', 'kidiray']),
  where: words(['kayerda', 'kayerdan', 'kayer', 'manzil', 'adres', 'address', 'joylash', 'yakin', 'blizk', 'ryadom', 'near', 'where', '=gde', 'metro', 'harita', 'map', 'tuman', 'rayon', 'district']),
  free: /(?:^|\s)bosh(?:mi|i|ligi|lik|lar)?(?=\s|$)|(?:^|\s)(?:vakt bormi|vakti bormi|joy bormi|band emas|bandmi|svobod|free|available|slot|okno|okna|zanyat|vakt kolganmi)/,
  book: words(['bron', 'band kil', 'zakaz', 'buyurtma', 'rezerv', '=book', 'booking', 'zapis']),
  how: words(['kanday', 'kak', 'how', 'nima kilish', 'yoriknoma']),
  cancel: words(['bekor', 'otmen', 'otkaz', 'cancel', 'perenes', 'kochir', 'ozgartir', 'reschedul', 'change']),
  refund: words(['pul kaytar', 'pulni kaytar', 'kaytarib ber', 'pul kaytadimi', 'vozvrat', 'vernut', 'refund', 'money back', 'kaytaras', 'kaytarish', 'pulimni', 'pulim kayt']),
  pay: words(['tolov', 'tola', 'click', 'klik', 'payme', 'peyme', 'uzcard', 'uzkard', 'humo', 'visa', 'master', 'karta', 'card', 'nakd', 'nalich', 'cash', 'oplat', '=pay', 'payment', 'google pay', 'apple pay', 'perevod', 'otkazma']),
  cashLike: words(['nakd', 'nalich', 'cash', 'payme', 'peyme', 'apple pay', 'perevod', 'otkazma', 'rasrochk', 'nasiya', 'muddatli']),
  discount: words(['chegirma', 'skidk', 'aksiya', 'promo', 'promokod', 'obuna', 'podpisk', '=pro', 'standard', 'standart', 'discount', 'subscription', 'litsenziya', 'license', 'bonus', 'keshbek', 'cashback']),
  hours: words(['ish vakti', 'ish vakt', 'soat nechada', 'soat nechigacha', 'nechigacha', 'nechagacha', 'nechchigacha', 'ochik', 'yopik', 'yopiladi', 'kechasi', 'tunda', 'erta tong', 'ertalab', 'ish rejim', 'grafik', 'vremya rabot', 'chasi rabot', 'do skolki', 'otkrit', 'zakrit', 'open', 'close', 'working hours', '24 7', 'dam olish kun', 'shanba', 'yakshanba', 'vihodn', 'weekend', 'bayram', 'prazdnik']),
  duration: words(['necha soat', 'nechchi soat', 'soatdan kop', 'soatdan ortik', 'kop bron', 'uzokrok', 'dolshe', 'longer', 'more than', 'minimal', 'eng kam', 'kamida', 'maksimal', 'eng kop', 'kun boyi', 'butun kun', 'yarim soat', '30 minut', 'polchasa', 'skolko chasov', 'minimum', 'maximum', 'how long', 'whole day', 'ves den', 'uzaytir', 'prodl', 'extend']),
  equipment: words(['jihoz', 'uskuna', 'chirok', 'svet', 'yoruglik', 'kamera', 'camera', 'mikrofon', 'microphone', '=fon', 'fonlar', 'softboks', 'oborudovan', 'equipment', 'gear', 'light', 'shtativ', 'tripod', 'tehnika', 'apparat', 'prop', 'rekvizit']),
  capacity: words(['necha kishi', 'nechta odam', 'nechchi kishi', 'kishi', 'odam', 'nafar', 'sigadi', 'chelovek', 'people', 'person', 'guests', 'jamoa', 'guruh', 'gruppa', 'team', 'maydon', 'kvadrat', 'ploshad', 'm2', 'katta joy', 'kichik joy']),
  parking: words(['parkovk', 'avtoturargoh', 'turargoh', 'turarjoy', 'mashina koyish', 'mashinani kayerga', 'parking']),
  contact: words(['operator', 'admin', 'menejer', 'manager', 'telefon rakam', 'nomer', 'aloka', 'boglan', 'svyaz', 'kontakt', 'contact', '=call', 'kongirok', 'jonli odam', 'odam bilan', 'human', 'jaloba', 'shikoyat', 'complain', 'telegram', 'support', 'podderjk']),
  guide: words(['yoriknoma', 'kollanma', 'video dars', 'kanday foydalan', 'instruktsi', 'kak polzov', 'guide', 'tutorial', 'how to use', 'kanday ishlaydi']),
  receipt: words(['chek', 'kvitansi', 'kvitants', 'receipt', 'check', 'invoice', 'faktura', 'hisob faktura']),
  settings: words(['=til', 'tilni', 'yazik', 'language', 'tungi rejim', 'kunduzgi rejim', 'dark mode', 'light mode', 'temn', '=tema', 'theme', 'fasl', '=kor', 'snow', 'sneg', 'sozlama', 'nastroyk', 'settings', 'sakura', 'barg', 'mavsum', 'sezon', 'season', 'fon rasm']),
  late: words(['kechik', 'kechiksam', 'opazd', 'late', 'erta kelsam', 'ertarok kel', 'rano prid', 'early']),
  rude: words(['ahmok', 'tentak', 'dura', 'idiot', 'stupid', 'jinni', 'bekorchi', 'foydasiz', 'useless']),
  ack: words(['=ha', '=hа', '=ok', '=okey', '=okay', '=hop', '=mayli', '=da', '=net', '=yes', '=no', '=yok', '=ponyatno', '=tushunarli', '=yahshi', '=horosho', '=ladno', '=aha', '=ага', '=ага']),
  food: words(['ovkat olib', 'ichimlik', 'choy', 'kofe', 'coffee', 'eda s soboy', 'napit', 'drink']),
  pets: words(['=it', 'kuchuk', 'mushuk', 'hayvon', 'sobak', 'kosh', 'pet', 'dog', 'cat']),
};

export type IntentId =
  | 'greet' | 'thanks' | 'bye' | 'who' | 'rude' | 'free' | 'book' | 'cancel' | 'refund' | 'pay' | 'discount' | 'hours'
  | 'duration' | 'equipment' | 'capacity' | 'parking' | 'contact' | 'guide' | 'receipt' | 'settings' | 'late' | 'food' | 'pets'
  | 'price' | 'cheap' | 'expensive' | 'where' | 'studio' | 'recommend' | 'ack' | 'unknown';

/** Xabarning asosiy niyati (testlar uchun ham ochiq). */
export function classify(message: string): { intent: IntentId; greeting: boolean; ents: Entities } {
  const n = normalize(message);
  const ents = entities(n);
  const greeting = RE.greet.test(n);
  const has = (k: keyof typeof RE) => RE[k].test(n);
  const topical = (): IntentId | null => {
    if (has('rude')) return 'rude';
    if (has('refund')) return 'refund';
    if (has('cancel')) return 'cancel';
    if (has('contact')) return 'contact';
    if (has('guide')) return 'guide';
    if (has('free') || (has('book') && (ents.dayOffset !== undefined || ents.studio))) return 'free';
    if (has('pay')) return 'pay';
    if (has('discount')) return 'discount';
    if (has('parking')) return 'parking';
    if (has('late')) return 'late';
    if (has('food')) return 'food';
    if (has('pets')) return 'pets';
    if (has('settings')) return 'settings';
    if (has('duration')) return 'duration';
    if (has('hours')) return 'hours';
    if (has('receipt')) return 'receipt';
    if (has('capacity') || ents.people) return 'capacity';
    if (has('equipment') && !ents.purpose) return 'equipment';
    if (has('cheap')) return 'cheap';
    if (has('expensive')) return 'expensive';
    if (has('price')) return 'price';
    if (has('book')) return 'book';
    if ((ents.district || has('where')) && !ents.purpose) return 'where';
    if (ents.studio && (!ents.purpose || ents.purpose.ids[0] === ents.studio.id)) return 'studio';
    if (ents.purpose || ents.type) return 'recommend';
    if (ents.studio) return 'studio';
    if (has('who')) return 'who';
    if (has('thanks')) return 'thanks';
    if (has('bye')) return 'bye';
    if (has('recommend')) return 'recommend';
    return null;
  };
  const t = topical();
  if (t) return { intent: t, greeting, ents };
  if (greeting) return { intent: 'greet', greeting, ents };
  if (has('ack')) return { intent: 'ack', greeting, ents };
  return { intent: 'unknown', greeting, ents };
}

// ---------- javoblar ----------
const L = <T,>(lang: Lang, v: Record<Lang, T>) => v[lang];
const link = (s: Studio, extra = ''): AgentLink => ({ label: `${s.name} →`, href: `#/studiya/${s.id}${extra}` });
const PRO = 0.9; // AI Agent faqat Pro’da — 10% chegirma

function line(f: Formatters, s: Studio, withDistrict = true): string {
  const d = withDistrict ? `, ${districtName(s.districtId, f.lang)}` : '';
  return `• **${s.name}** — ${s.highlight[f.lang]}${d}: ${f.price(s.pricePerHour)} ${f.t('common.perHour')}`;
}

async function freeWindows(s: Studio, date: string, now: Date) {
  const busy = await bookingRepository.getBusy(s.id, date);
  const starts = findFreeSlots(s, date, 1, busy, now, 0, Infinity)
    .map((r) => r.start)
    .sort((a, b) => a - b);
  const windows: { start: number; end: number }[] = [];
  for (const st of starts) {
    const last = windows[windows.length - 1];
    if (last && last.end === st) last.end = st + 60;
    else windows.push({ start: st, end: st + 60 });
  }
  return { windows, freeHours: starts.length };
}

const GREET: Record<Lang, string> = {
  uz: 'Salom! Sizga qanday yordam bera olaman?',
  en: 'Hi! How can I help you?',
  ru: 'Здравствуйте! Чем могу помочь?',
};

const EXAMPLES: Record<Lang, string> = {
  uz: 'Masalan, shunday yozishingiz mumkin:\n• “Portret uchun studiya kerak”\n• “Chilonzorda studiya bormi?”\n• “Ertaga Neon Box bo‘shmi?”\n• “Eng arzon podkast studiyasi qaysi?”',
  en: 'For example, you can write:\n• “I need a studio for portraits”\n• “Is there a studio in Chilanzar?”\n• “Is Neon Box free tomorrow?”\n• “What’s the cheapest podcast studio?”',
  ru: 'Например, можно написать:\n• «Нужна студия для портрета»\n• «Есть студия в Чиланзаре?»\n• «Neon Box завтра свободен?»\n• «Какая самая дешёвая студия для подкаста?»',
};

export async function replyTo(message: string, uiLang: Lang, now: Date = new Date()): Promise<AgentAnswer> {
  const lang = detectLang(message, uiLang);
  const f = makeFormatters(lang);
  const { intent, greeting, ents } = classify(message);
  const n = normalize(message);
  const salaam = RE.salaam.test(n);
  const hello = L(lang, { uz: salaam ? 'Va alaykum assalom!' : 'Salom!', en: 'Hi!', ru: 'Здравствуйте!' });
  const answer = await build(intent, ents, f, now, n);
  if (greeting && intent !== 'greet') return { ...answer, text: `${hello} ${answer.text}` };
  return answer;
}

async function build(intent: IntentId, e: Entities, f: Formatters, now: Date, n: string): Promise<AgentAnswer> {
  const lang = f.lang;
  const per = f.t('common.perHour');
  const pool = (list: Studio[]) => (e.type ? list.filter((s) => s.type === e.type) : list);
  const byPrice = (list: Studio[]) => [...list].sort((a, b) => a.pricePerHour - b.pricePerHour);

  switch (intent) {
    case 'greet': {
      const salaam = RE.salaam.test(n);
      if (RE.howAreYou.test(n)) {
        return {
          text: L(lang, {
            uz: `${salaam ? 'Va alaykum assalom! ' : 'Salom! '}Rahmat, yaxshi — har doimgidek studiyalar bilan bandman. Sizga qanday yordam bera olaman?`,
            en: 'Hi! I’m great, thanks — busy with studios as always. How can I help you?',
            ru: 'Здравствуйте! Спасибо, всё отлично — как всегда, занят студиями. Чем могу помочь?',
          }),
        };
      }
      return { text: salaam && lang === 'uz' ? 'Va alaykum assalom! Sizga qanday yordam bera olaman?' : GREET[lang] };
    }

    case 'thanks':
      return {
        text: L(lang, {
          uz: 'Arzimaydi! Yana savolingiz bo‘lsa, bemalol yozing — yordam berishdan xursandman.',
          en: 'You’re welcome! If you have more questions, just ask — happy to help.',
          ru: 'Пожалуйста! Если будут ещё вопросы — пишите, с радостью помогу.',
        }),
      };

    case 'bye':
      return {
        text: L(lang, {
          uz: 'Xayr! Suratga olishingiz omadli o‘tsin. Kerak bo‘lsam, shu yerdaman.',
          en: 'Bye! Have a great shoot. I’m here whenever you need me.',
          ru: 'До свидания! Удачной съёмки. Если понадоблюсь — я здесь.',
        }),
      };

    case 'ack':
      return {
        text: L(lang, {
          uz: 'Tushunarli! Yana nima bilan yordam beray?',
          en: 'Got it! What else can I help with?',
          ru: 'Понял! Чем ещё помочь?',
        }),
      };

    case 'rude':
      return {
        text: L(lang, {
          uz: 'Kechirasiz, agar javobim yoqmagan bo‘lsa. Keling, birga to‘g‘ri studiyani topamiz — qanday suratga olish rejalashtiryapsiz?',
          en: 'Sorry if my answer wasn’t helpful. Let’s find the right studio together — what are you planning to shoot?',
          ru: 'Извините, если ответ не помог. Давайте вместе подберём студию — что планируете снимать?',
        }),
      };

    case 'who':
      return {
        text: L(lang, {
          uz: `Men **Kadr AI** — studiya bron qilish bo‘yicha yordamchiman. Quyidagilarda yordam beraman:\n\n• maqsadingizga mos studiya tanlash (portret, klip, podkast, mahsulot…)\n• narxlar va chegirmalar\n• bo‘sh vaqtlarni tekshirish\n• tuman bo‘yicha studiya topish\n• to‘lov, chek va bronni bekor qilish\n\n${EXAMPLES.uz}`,
          en: `I’m **Kadr AI**, your studio booking assistant. I can help with:\n\n• picking a studio for your shoot (portrait, music video, podcast, product…)\n• prices and discounts\n• checking free times\n• finding studios by district\n• payment, receipts and cancellations\n\n${EXAMPLES.en}`,
          ru: `Я **Kadr AI** — помощник по бронированию студий. Помогу:\n\n• подобрать студию под задачу (портрет, клип, подкаст, предметка…)\n• с ценами и скидками\n• проверить свободное время\n• найти студию по району\n• с оплатой, чеками и отменой брони\n\n${EXAMPLES.ru}`,
        }),
      };

    case 'studio': {
      const s = e.studio!;
      return {
        text: L(lang, {
          uz: `**${s.name}** — ${s.description.uz}\n\n• Narx: ${f.price(s.pricePerHour)} ${per} (Pro bilan ${f.price(Math.round(s.pricePerHour * PRO))})\n• Manzil: ${districtName(s.districtId, lang)}, ${s.address.uz}\n• ${s.area} m², ${s.capacity} kishigacha\n• Ish vaqti: ${f.time(s.openHour * 60)}–${f.time(s.closeHour * 60)}`,
          en: `**${s.name}** — ${s.description.en}\n\n• Price: ${f.price(s.pricePerHour)} ${per} (${f.price(Math.round(s.pricePerHour * PRO))} with Pro)\n• Address: ${districtName(s.districtId, lang)}, ${s.address.en}\n• ${s.area} m², up to ${s.capacity} people\n• Open: ${f.time(s.openHour * 60)}–${f.time(s.closeHour * 60)}`,
          ru: `**${s.name}** — ${s.description.ru}\n\n• Цена: ${f.price(s.pricePerHour)} ${per} (с Pro — ${f.price(Math.round(s.pricePerHour * PRO))})\n• Адрес: ${districtName(s.districtId, lang)}, ${s.address.ru}\n• ${s.area} м², до ${s.capacity} человек\n• Время работы: ${f.time(s.openHour * 60)}–${f.time(s.closeHour * 60)}`,
        }),
        links: [link(s)],
      };
    }

    case 'recommend': {
      if (!e.purpose && !e.type) {
        return {
          text: L(lang, {
            uz: `Albatta, yordam beraman! Qanday suratga olish rejalashtiryapsiz? Portret, to‘y yoki love story, klip, reklama, podkast, mahsulot yoki taom surati — maqsadni yozsangiz, eng mos studiyani taklif qilaman.`,
            en: 'Sure, happy to help! What are you planning to shoot — portraits, a wedding or love story, a music video, an ad, a podcast, product or food photos? Tell me and I’ll suggest the best studio.',
            ru: 'Конечно, помогу! Что планируете снимать — портрет, свадьбу или love story, клип, рекламу, подкаст, предметку или еду? Напишите задачу, и я предложу подходящую студию.',
          }),
        };
      }
      let list = e.purpose ? e.purpose.ids.map((id) => studios.find((s) => s.id === id)!).filter(Boolean) : byPrice(pool(studios));
      let note = '';
      if (e.district) {
        const near = list.filter((s) => s.districtId === e.district);
        if (near.length) list = [...near, ...list.filter((s) => s.districtId !== e.district)];
        else {
          const dn = districtName(e.district, lang);
          note = L(lang, {
            uz: `${dn} tumanida bunga mos studiya yo‘q, lekin boshqa tumanda bor. `,
            en: `There’s no matching studio in ${dn}, but there is one nearby. `,
            ru: `В районе ${dn} подходящей студии нет, но есть в другом районе. `,
          });
        }
      }
      const [best, ...rest] = list;
      const what = e.purpose ? e.purpose.label[lang] : f.t(`type.${e.type}` as StringKey);
      const others = rest.slice(0, 2).map((s) => line(f, s)).join('\n');
      return {
        text: L(lang, {
          uz: `${note}${note ? what : what.charAt(0).toUpperCase() + what.slice(1)} uchun **${best.name}** ni tavsiya qilaman: ${best.description.uz}\n\n• ${f.price(best.pricePerHour)} ${per}, Pro bilan ${f.price(Math.round(best.pricePerHour * PRO))}\n• ${districtName(best.districtId, lang)}, ${best.address.uz}${others ? `\n\nYana mos variantlar:\n${others}` : ''}`,
          en: `${note}For ${what} I recommend **${best.name}**: ${best.description.en}\n\n• ${f.price(best.pricePerHour)} ${per}, ${f.price(Math.round(best.pricePerHour * PRO))} with Pro\n• ${districtName(best.districtId, lang)}, ${best.address.en}${others ? `\n\nOther good options:\n${others}` : ''}`,
          ru: `${note}Для ${what} рекомендую **${best.name}**: ${best.description.ru}\n\n• ${f.price(best.pricePerHour)} ${per}, с Pro — ${f.price(Math.round(best.pricePerHour * PRO))}\n• ${districtName(best.districtId, lang)}, ${best.address.ru}${others ? `\n\nЕщё подойдут:\n${others}` : ''}`,
        }),
        links: [best, ...rest.slice(0, 2)].map((s) => link(s)),
      };
    }

    case 'where': {
      if (e.studio && !e.district) {
        const s = e.studio;
        return {
          text: L(lang, {
            uz: `**${s.name}** manzili: ${districtName(s.districtId, lang)} tumani, ${s.address.uz}. Studiya sahifasida xaritada joylashuvi ko‘rsatilgan.`,
            en: `**${s.name}** is at ${s.address.en}, ${districtName(s.districtId, lang)} district. The studio page shows it on the map.`,
            ru: `**${s.name}** находится по адресу: ${s.address.ru}, район ${districtName(s.districtId, lang)}. На странице студии есть карта.`,
          }),
          links: [link(s)],
        };
      }
      if (e.district) {
        const here = pool(studios).filter((s) => s.districtId === e.district);
        const name = districtName(e.district, lang);
        if (here.length) {
          return {
            text: L(lang, {
              uz: `${name} tumanida ${here.length} ta studiya bor:\n\n${here.map((s) => `${line(f, s, false)}\n  ${s.address.uz}`).join('\n')}`,
              en: `There ${here.length === 1 ? 'is 1 studio' : `are ${here.length} studios`} in ${name}:\n\n${here.map((s) => `${line(f, s, false)}\n  ${s.address.en}`).join('\n')}`,
              ru: `В районе ${name} студий: ${here.length}\n\n${here.map((s) => `${line(f, s, false)}\n  ${s.address.ru}`).join('\n')}`,
            }),
            links: here.map((s) => link(s)),
          };
        }
        const d = DISTRICTS.find((x) => x.id === e.district)!;
        const dist = (s: Studio) => Math.hypot(s.coords[0] - d.center[0], s.coords[1] - d.center[1]);
        const near = [...pool(studios)].sort((a, b) => dist(a) - dist(b)).slice(0, 2);
        return {
          text: L(lang, {
            uz: `Afsus, ${name} tumanida hozircha studiya yo‘q. Eng yaqinlari:\n\n${near.map((s) => line(f, s)).join('\n')}\n\nXaritada barcha studiyalarni “Studiyalar” sahifasida ko‘rishingiz mumkin.`,
            en: `Sorry, there are no studios in ${name} yet. The closest ones:\n\n${near.map((s) => line(f, s)).join('\n')}\n\nYou can see all studios on the map on the “Studios” page.`,
            ru: `К сожалению, в районе ${name} пока нет студий. Ближайшие:\n\n${near.map((s) => line(f, s)).join('\n')}\n\nВсе студии на карте — на странице «Студии».`,
          }),
          links: near.map((s) => link(s)),
        };
      }
      const counts = DISTRICTS.map((d) => ({ d, c: studios.filter((s) => s.districtId === d.id).length })).filter((x) => x.c > 0);
      return {
        text: L(lang, {
          uz: `Studiyalarimiz Toshkentning ${counts.length} ta tumanida joylashgan:\n\n${counts.map((x) => `• ${x.d.name.uz} — ${x.c} ta`).join('\n')}\n\nQaysi tuman sizga qulay? Yozsangiz, o‘sha yerdagi studiyalarni ko‘rsataman.`,
          en: `Our studios are in ${counts.length} districts of Tashkent:\n\n${counts.map((x) => `• ${x.d.name.en} — ${x.c}`).join('\n')}\n\nWhich district suits you? Tell me and I’ll show the studios there.`,
          ru: `Наши студии находятся в ${counts.length} районах Ташкента:\n\n${counts.map((x) => `• ${x.d.name.ru} — ${x.c}`).join('\n')}\n\nКакой район вам удобен? Напишите — покажу студии там.`,
        }),
        links: [{ label: `${f.t('nav.studios')} →`, href: '#/' }],
      };
    }

    case 'price':
    case 'cheap':
    case 'expensive': {
      if (e.studio && intent === 'price') {
        const s = e.studio;
        return {
          text: L(lang, {
            uz: `**${s.name}** narxi — ${f.price(s.pricePerHour)} ${per}. Sizning Pro obunangiz bilan ${f.price(Math.round(s.pricePerHour * PRO))} bo‘ladi.\n\nMasalan, 2 soat: ${f.price(Math.round(s.pricePerHour * 2 * PRO))}.`,
            en: `**${s.name}** costs ${f.price(s.pricePerHour)} ${per}. With your Pro plan it’s ${f.price(Math.round(s.pricePerHour * PRO))}.\n\nFor example, 2 hours: ${f.price(Math.round(s.pricePerHour * 2 * PRO))}.`,
            ru: `**${s.name}** — ${f.price(s.pricePerHour)} ${per}. С вашей подпиской Pro — ${f.price(Math.round(s.pricePerHour * PRO))}.\n\nНапример, 2 часа: ${f.price(Math.round(s.pricePerHour * 2 * PRO))}.`,
          }),
          links: [link(s)],
        };
      }
      let list = byPrice(pool(e.district ? studios.filter((s) => s.districtId === e.district) : studios));
      if (!list.length) list = byPrice(pool(studios));
      if (intent === 'cheap') {
        const top = list.slice(0, 3);
        return {
          text: L(lang, {
            uz: `Eng arzon variantlar:\n\n${top.map((s) => line(f, s)).join('\n')}\n\nPro obunangiz bilan har biriga yana 10% chegirma qo‘llanadi.`,
            en: `The most affordable options:\n\n${top.map((s) => line(f, s)).join('\n')}\n\nYour Pro plan takes another 10% off each.`,
            ru: `Самые доступные варианты:\n\n${top.map((s) => line(f, s)).join('\n')}\n\nС подпиской Pro на каждую — ещё −10%.`,
          }),
          links: top.map((s) => link(s)),
        };
      }
      if (intent === 'expensive') {
        const top = [...list].reverse().slice(0, 2);
        return {
          text: L(lang, {
            uz: `Eng katta va premium studiyalar:\n\n${top.map((s) => `${line(f, s)} (${s.area} m², ${s.capacity} kishigacha)`).join('\n')}`,
            en: `The biggest premium studios:\n\n${top.map((s) => `${line(f, s)} (${s.area} m², up to ${s.capacity} people)`).join('\n')}`,
            ru: `Самые большие премиальные студии:\n\n${top.map((s) => `${line(f, s)} (${s.area} м², до ${s.capacity} человек)`).join('\n')}`,
          }),
          links: top.map((s) => link(s)),
        };
      }
      const lo = list[0];
      const hi = list[list.length - 1];
      return {
        text: L(lang, {
          uz: `Narxlar soatbay: ${f.price(lo.pricePerHour)} dan ${f.price(hi.pricePerHour)} gacha.\n\n${list.map((s) => line(f, s)).join('\n')}\n\nPro obunangiz bilan barcha narxlarga 10% chegirma avtomatik qo‘llanadi.`,
          en: `Hourly prices range from ${f.price(lo.pricePerHour)} to ${f.price(hi.pricePerHour)}.\n\n${list.map((s) => line(f, s)).join('\n')}\n\nYour Pro plan automatically takes 10% off all of them.`,
          ru: `Цены за час: от ${f.price(lo.pricePerHour)} до ${f.price(hi.pricePerHour)}.\n\n${list.map((s) => line(f, s)).join('\n')}\n\nС подпиской Pro на все цены автоматически действует скидка 10%.`,
        }),
      };
    }

    case 'free': {
      const offset = e.dayOffset ?? 1;
      const date = addDays(toISODate(now), offset);
      const dayWord = L(lang, {
        uz: offset === 0 ? 'bugun' : offset === 1 ? 'ertaga' : 'indinga',
        en: offset === 0 ? 'today' : offset === 1 ? 'tomorrow' : 'the day after tomorrow',
        ru: offset === 0 ? 'сегодня' : offset === 1 ? 'завтра' : 'послезавтра',
      });
      const need = e.hours && (ALLOWED_DURATIONS as readonly number[]).includes(e.hours) ? e.hours : 1;
      if (e.studio) {
        const s = e.studio;
        const { windows } = await freeWindows(s, date, now);
        const fit = windows.filter((w) => w.end - w.start >= need * 60);
        const list = fit.map((w) => `• ${f.range(w.start, w.end)}`).join('\n');
        return {
          text: fit.length
            ? L(lang, {
                uz: `Tekshirdim: ${dayWord} (${f.dateLong(date)}) **${s.name}** da shu vaqtlar bo‘sh${need > 1 ? ` (${need} soatlik bron sig‘adi)` : ''}:\n\n${list}\n\nStudiya sahifasida vaqtni tanlab, darhol bron qilishingiz mumkin.`,
                en: `I checked: ${dayWord} (${f.dateLong(date)}) **${s.name}** is free at${need > 1 ? ` (room for ${need} hours)` : ''}:\n\n${list}\n\nPick a time on the studio page to book right away.`,
                ru: `Проверил: ${dayWord} (${f.dateLong(date)}) в **${s.name}** свободно${need > 1 ? ` (поместится ${need} ч)` : ''}:\n\n${list}\n\nВыберите время на странице студии и бронируйте сразу.`,
              })
            : L(lang, {
                uz: `Afsus, ${dayWord} **${s.name}** da${need > 1 ? ` ${need} soatlik` : ''} bo‘sh vaqt qolmagan. Boshqa kunni ko‘ring yoki “${dayWord} qaysi studiya bo‘sh?” deb so‘rang.`,
                en: `Sorry, **${s.name}** has no free${need > 1 ? ` ${need}-hour` : ''} slot ${dayWord}. Try another day or ask “which studio is free ${dayWord}?”`,
                ru: `К сожалению, ${dayWord} в **${s.name}** нет свободного времени${need > 1 ? ` на ${need} ч` : ''}. Попробуйте другой день или спросите «какая студия свободна ${dayWord}?»`,
              }),
          links: [link(s, `?sana=${date}${need > 1 ? `&soat=${need}` : ''}`)],
        };
      }
      const cand = pool(e.district ? studios.filter((s) => s.districtId === e.district) : e.purpose ? e.purpose.ids.map((id) => studios.find((s) => s.id === id)!) : studios);
      const rows = await Promise.all(cand.map(async (s) => ({ s, ...(await freeWindows(s, date, now)) })));
      const top = rows.filter((r) => r.freeHours > 0).sort((a, b) => b.freeHours - a.freeHours).slice(0, 4);
      if (!top.length) {
        return {
          text: L(lang, {
            uz: `Afsus, ${dayWord} mos studiyalarda bo‘sh vaqt qolmagan. Boshqa kunni ko‘rib chiqamizmi?`,
            en: `Sorry, there’s no free time ${dayWord} in matching studios. Shall we look at another day?`,
            ru: `К сожалению, ${dayWord} в подходящих студиях нет свободного времени. Посмотрим другой день?`,
          }),
        };
      }
      const list = top.map((r) => `• **${r.s.name}** — ${L(lang, { uz: `${r.freeHours} soat bo‘sh`, en: `${r.freeHours} h free`, ru: `свободно ${r.freeHours} ч` })}, ${L(lang, { uz: 'masalan', en: 'e.g.', ru: 'например' })} ${f.range(r.windows[0].start, r.windows[0].end)}`).join('\n');
      return {
        text: L(lang, {
          uz: `${dayWord.charAt(0).toUpperCase() + dayWord.slice(1)} (${f.dateLong(date)}) eng ko‘p bo‘sh vaqti bor studiyalar:\n\n${list}\n\nAniq studiya nomini yozsangiz (masalan, “${top[0].s.name} ${dayWord} bo‘shmi?”), barcha bo‘sh oraliqlarni ko‘rsataman.`,
          en: `Studios with the most free time ${dayWord} (${f.dateLong(date)}):\n\n${list}\n\nName a studio (e.g. “Is ${top[0].s.name} free ${dayWord}?”) and I’ll list all its free windows.`,
          ru: `Больше всего свободного времени ${dayWord} (${f.dateLong(date)}):\n\n${list}\n\nНапишите название студии (например, «${top[0].s.name} ${dayWord} свободна?») — покажу все окна.`,
        }),
        links: top.slice(0, 3).map((r) => link(r.s, `?sana=${date}`)),
      };
    }

    case 'book':
      return {
        text: L(lang, {
          uz: `Bron qilish juda oson:\n\n• **Studiyalar** sahifasida studiyani tanlang\n• sana, boshlanish vaqti va davomiylikni (1–3 soat) belgilang\n• “Bron qilish” → ism, familiya, telefon → “Keyingisi”\n• Click, bank kartasi yoki Google Pay bilan to‘lang\n\nTo‘lovdan so‘ng QR kodli elektron chek chiqadi. Qaysi studiyani band qilmoqchisiz? Bo‘sh vaqtini tekshirib beraman.`,
          en: `Booking is easy:\n\n• pick a studio on the **Studios** page\n• choose the date, start time and duration (1–3 hours)\n• “Book” → first name, last name, phone → “Next”\n• pay with Click, a bank card or Google Pay\n\nAfter payment you get an e-receipt with a QR code. Which studio would you like? I can check its free time.`,
          ru: `Забронировать просто:\n\n• выберите студию на странице **Студии**\n• укажите дату, время начала и длительность (1–3 часа)\n• «Забронировать» → имя, фамилия, телефон → «Далее»\n• оплатите через Click, банковскую карту или Google Pay\n\nПосле оплаты придёт электронный чек с QR-кодом. Какую студию хотите? Проверю свободное время.`,
        }),
        links: [{ label: `${f.t('nav.studios')} →`, href: '#/' }],
      };

    case 'cancel':
      return {
        text: L(lang, {
          uz: `Bronni bekor qilish uchun **Bronlarim** bo‘limiga kiring va kerakli bron yonidagi “Bekor qilish” tugmasini bosing. Vaqtni o‘zgartirmoqchi bo‘lsangiz, eskisini bekor qilib, yangi vaqtni bron qiling — bo‘shatilgan vaqt boshqalar uchun darhol ochiladi.`,
          en: `To cancel, open **My bookings** and press “Cancel” next to the booking. To change the time, cancel the old booking and book a new slot — the freed time opens up for others right away.`,
          ru: `Чтобы отменить бронь, откройте **Мои брони** и нажмите «Отменить» рядом с нужной бронью. Чтобы перенести время — отмените старую бронь и забронируйте новое время; освобождённое время сразу становится доступным.`,
        }),
        links: [{ label: `${f.t('nav.bookings')} →`, href: '#/bronlarim' }],
      };

    case 'refund':
      return {
        text: L(lang, {
          uz: `Bron bekor qilinganda to‘lov qaytariladi (bu demo saytda haqiqiy pul yechilmaydi, shuning uchun qaytarish ham ramziy). Bekor qilish — **Bronlarim** bo‘limida.`,
          en: `When a booking is cancelled, the payment is refunded (this is a demo — no real money is charged, so the refund is symbolic too). Cancel in **My bookings**.`,
          ru: `При отмене брони оплата возвращается (это демо — реальные деньги не списываются, поэтому и возврат символический). Отменить можно в **Мои брони**.`,
        }),
        links: [{ label: `${f.t('nav.bookings')} →`, href: '#/bronlarim' }],
      };

    case 'pay': {
      const extra = RE.cashLike.test(n)
        ? L(lang, {
            uz: '\n\nNaqd pul, Payme va bo‘lib to‘lash hozircha yo‘q — faqat yuqoridagi uch usul.',
            en: '\n\nCash, Payme and instalments aren’t available yet — only the three methods above.',
            ru: '\n\nНаличные, Payme и рассрочка пока недоступны — только три способа выше.',
          })
        : '';
      return {
        text: L(lang, {
          uz: `To‘lovning uch usuli bor:\n\n• **Click** — telefon raqam va SMS kod\n• **Bank kartasi** — Uzcard, Humo, Visa, Mastercard\n• **Google Pay** — bir bosishda\n\nTo‘lov bron paytida qilinadi, so‘ng QR kodli chek chiqadi.${extra}`,
          en: `There are three ways to pay:\n\n• **Click** — phone number and SMS code\n• **Bank card** — Uzcard, Humo, Visa, Mastercard\n• **Google Pay** — one tap\n\nYou pay while booking and get a receipt with a QR code.${extra}`,
          ru: `Есть три способа оплаты:\n\n• **Click** — номер телефона и SMS-код\n• **Банковская карта** — Uzcard, Humo, Visa, Mastercard\n• **Google Pay** — в одно касание\n\nОплата при бронировании, после неё — чек с QR-кодом.${extra}`,
        }),
      };
    }

    case 'discount':
      return {
        text: L(lang, {
          uz: `Chegirmalar obuna orqali beriladi:\n\n• **Standard** — har bronga 5%, reklamasiz\n• **Pro** — har bronga 10%, reklamasiz va AI Agent\n\nSizda Pro faol — 10% chegirma barcha bronlarga avtomatik qo‘llanadi. Alohida promokodlar hozircha yo‘q.`,
          en: `Discounts come with a plan:\n\n• **Standard** — 5% off every booking, no ads\n• **Pro** — 10% off every booking, no ads and the AI Agent\n\nYou have Pro — 10% comes off every booking automatically. There are no separate promo codes yet.`,
          ru: `Скидки дают подписки:\n\n• **Standard** — 5% на каждую бронь, без рекламы\n• **Pro** — 10% на каждую бронь, без рекламы и AI-агент\n\nУ вас Pro — скидка 10% применяется автоматически. Отдельных промокодов пока нет.`,
        }),
        links: [{ label: `${f.t('nav.plans')} →`, href: '#/obunalar' }],
      };

    case 'hours': {
      const list = (e.studio ? [e.studio] : pool(studios)).map((s) => `• **${s.name}** — ${f.time(s.openHour * 60)}–${f.time(s.closeHour * 60)}`).join('\n');
      const late = [...studios].sort((a, b) => b.closeHour - a.closeHour)[0];
      return {
        text: L(lang, {
          uz: `Studiyalar har kuni, dam olish kunlari ham ishlaydi. Ish vaqti:\n\n${list}${e.studio ? '' : `\n\nEng kech — **${late.name}** (${f.time(late.closeHour * 60)} gacha).`}`,
          en: `Studios are open every day, weekends included. Hours:\n\n${list}${e.studio ? '' : `\n\nLatest closing — **${late.name}** (until ${f.time(late.closeHour * 60)}).`}`,
          ru: `Студии работают каждый день, включая выходные. Время работы:\n\n${list}${e.studio ? '' : `\n\nДольше всех открыта **${late.name}** (до ${f.time(late.closeHour * 60)}).`}`,
        }),
      };
    }

    case 'duration':
      return {
        text: L(lang, {
          uz: `Bitta bron **1, 2 yoki 3 soat** bo‘ladi, vaqt soatbay tanlanadi. Ko‘proq vaqt kerak bo‘lsa, ketma-ket ikki bron qiling (masalan, 3 + 2 soat). Yarim soatlik bron hozircha yo‘q.`,
          en: `A booking is **1, 2 or 3 hours**, starting on the hour. Need more? Make two back-to-back bookings (e.g. 3 + 2 hours). Half-hour bookings aren’t available yet.`,
          ru: `Одна бронь — **1, 2 или 3 часа**, начало ровно в час. Нужно дольше — сделайте две брони подряд (например, 3 + 2 часа). Бронь на полчаса пока недоступна.`,
        }),
      };

    case 'equipment': {
      if (e.studio) {
        const s = e.studio;
        return {
          text: L(lang, {
            uz: `**${s.name}** jihozlari:\n\n${s.equipment.uz.map((x) => `• ${x}`).join('\n')}\n\nBarchasi narxga kiritilgan.`,
            en: `**${s.name}** equipment:\n\n${s.equipment.en.map((x) => `• ${x}`).join('\n')}\n\nAll included in the price.`,
            ru: `Оборудование **${s.name}**:\n\n${s.equipment.ru.map((x) => `• ${x}`).join('\n')}\n\nВсё входит в стоимость.`,
          }),
          links: [link(s)],
        };
      }
      return {
        text: L(lang, {
          uz: `Har bir studiyada asosiy jihozlar narxga kiritilgan (chiroqlar, fonlar, shtativlar). Ba’zi o‘ziga xosliklar:\n\n• **Kadr Sahna** — xromakey 8×5 m, telesuflyor\n• **Katta Pavilyon** — yoritish panjarasi, dolli va kran\n• **Suhbat Xonasi** — 4 kamera va 4 mikrofon\n• **Ovoz Uyi** — kondensator mikrofon va ovoz rejissyori\n• **Ta’m Studio** — yuqoridan suratga olish ustuni\n\nQaysi studiya qiziqtiradi? Nomini yozsangiz, to‘liq ro‘yxatini beraman.`,
          en: `Every studio includes the basics (lights, backdrops, stands). Some highlights:\n\n• **Kadr Sahna** — 8×5 m green screen, teleprompter\n• **Katta Pavilyon** — lighting grid, dolly and crane\n• **Suhbat Xonasi** — 4 cameras and 4 mics\n• **Ovoz Uyi** — condenser mic and a sound engineer\n• **Ta’m Studio** — overhead camera rig\n\nWhich studio are you interested in? Name it and I’ll list everything.`,
          ru: `В каждой студии базовое оборудование входит в цену (свет, фоны, стойки). Особенности:\n\n• **Kadr Sahna** — хромакей 8×5 м, телесуфлёр\n• **Katta Pavilyon** — световая решётка, рельсы и кран\n• **Suhbat Xonasi** — 4 камеры и 4 микрофона\n• **Ovoz Uyi** — конденсаторный микрофон и звукорежиссёр\n• **Ta’m Studio** — штанга для съёмки сверху\n\nКакая студия интересует? Напишите — дам полный список.`,
        }),
      };
    }

    case 'capacity': {
      const people = e.people;
      const list = (people ? pool(studios).filter((s) => s.capacity >= people) : pool(studios)).sort((a, b) => a.capacity - b.capacity);
      const show = list.slice(0, people ? 4 : 12);
      const rows = show.map((s) => `• **${s.name}** — ${L(lang, { uz: `${s.capacity} kishigacha`, en: `up to ${s.capacity} people`, ru: `до ${s.capacity} человек` })}, ${s.area} m²`).join('\n');
      if (people && !show.length) {
        return {
          text: L(lang, {
            uz: `${people} kishi uchun eng kattasi — **Katta Pavilyon** (40 kishigacha). Undan ko‘p bo‘lsa, alohida tadbir joyi kerak bo‘ladi.`,
            en: `For ${people} people, the largest option is **Katta Pavilyon** (up to 40). For more, you’d need an event venue.`,
            ru: `Для ${people} человек самый большой вариант — **Katta Pavilyon** (до 40). Если больше — нужна площадка для мероприятий.`,
          }),
        };
      }
      return {
        text: L(lang, {
          uz: `${people ? `${people} kishi sig‘adigan studiyalar` : 'Studiyalar sig‘imi'}:\n\n${rows}`,
          en: `${people ? `Studios that fit ${people} people` : 'Studio capacity'}:\n\n${rows}`,
          ru: `${people ? `Студии, где поместятся ${people} человек` : 'Вместимость студий'}:\n\n${rows}`,
        }),
        links: show.slice(0, 3).map((s) => link(s)),
      };
    }

    case 'parking':
      return {
        text: L(lang, {
          uz: `Aniq avtoturargoh ma’lumoti hozircha saytda yo‘q. **Katta Pavilyon** ga esa avtomobilning o‘zini ham kiritish mumkin. Manzil va xaritani har bir studiya sahifasida ko‘rasiz.`,
          en: `Exact parking info isn’t on the site yet. At **Katta Pavilyon** you can even drive a car onto the stage. Each studio page has the address and a map.`,
          ru: `Точной информации о парковке на сайте пока нет. А в **Katta Pavilyon** можно заехать на автомобиле прямо в павильон. Адрес и карта — на странице каждой студии.`,
        }),
      };

    case 'late':
      return {
        text: L(lang, {
          uz: `Bron qilingan vaqt qat’iy: kechiksangiz, tugash vaqti surilmaydi, chunki keyingi soat boshqa mijozga band bo‘lishi mumkin. Shuning uchun 10–15 daqiqa oldin kelishni maslahat beraman. Agar vaqt yetmasa, keyingi soat bo‘sh bo‘lsa, uni alohida bron qilishingiz mumkin.`,
          en: `Booked time is fixed: if you’re late, the end time doesn’t move, since the next hour may belong to another client. I recommend arriving 10–15 minutes early. If you need more time and the next hour is free, you can book it separately.`,
          ru: `Время брони фиксировано: при опоздании конец не сдвигается — следующий час может быть занят другим клиентом. Советую приходить за 10–15 минут. Если нужно больше времени и следующий час свободен, его можно забронировать отдельно.`,
        }),
      };

    case 'food':
      return {
        text: L(lang, {
          uz: `Suv, choy va kofe olib kirsa bo‘ladi. Ovqatni jihozlar va fonlardan uzoqroqda yeyishingizni so‘raymiz. Taom suratga olinadigan bo‘lsa — buning uchun maxsus **Ta’m Studio** bor.`,
          en: `Water, tea and coffee are fine. Please eat away from the equipment and backdrops. If you’re shooting food, there’s a dedicated studio — **Ta’m Studio**.`,
          ru: `Воду, чай и кофе приносить можно. Пожалуйста, ешьте подальше от оборудования и фонов. Если снимаете еду — для этого есть **Ta’m Studio**.`,
        }),
        links: [link(studios.find((s) => s.id === 'tam-studio')!)],
      };

    case 'pets':
      return {
        text: L(lang, {
          uz: `Uy hayvonlari bilan suratga olish mumkin — bu juda mashhur! Faqat bron paytida izohda yozib qo‘ying va fonlarni ehtiyot qiling. Buning uchun **Bahor Studio** yoki **Yorug‘ Loft** qulay.`,
          en: `Pet photo sessions are welcome — they’re very popular! Just mention it when booking and take care of the backdrops. **Bahor Studio** or **Yorug‘ Loft** work best.`,
          ru: `Съёмка с питомцами возможна — это очень популярно! Просто предупредите при бронировании и берегите фоны. Лучше всего подойдут **Bahor Studio** или **Yorug‘ Loft**.`,
        }),
      };

    case 'contact':
      return {
        text: L(lang, {
          uz: `Bu demo sayt, shuning uchun jonli operator yo‘q — barcha savollarga men javob beraman. Saytdan foydalanish bo‘yicha qisqa videolar **Yo‘riqnoma** bo‘limida.`,
          en: `This is a demo site, so there’s no live operator — I answer all questions. Short how-to videos are in the **Guide** section.`,
          ru: `Это демо-сайт, живого оператора нет — на все вопросы отвечаю я. Короткие видео о работе сайта — в разделе **Инструкция**.`,
        }),
        links: [{ label: `${f.t('nav.guide')} →`, href: '#/yoriqnoma' }],
      };

    case 'guide':
      return {
        text: L(lang, {
          uz: `**Yo‘riqnoma** bo‘limida 7 ta qisqa video bor: kirish va sozlamalar, studiya tanlash, vaqtni band qilish, to‘lov, chek, obuna va AI Agent. Har biri 30–40 soniya.`,
          en: `The **Guide** section has 7 short videos: sign-in and settings, picking a studio, booking a time, payment, receipts, plans and the AI Agent. Each is 30–40 seconds.`,
          ru: `В разделе **Инструкция** 7 коротких видео: вход и настройки, выбор студии, бронирование, оплата, чек, подписка и AI-агент. Каждое — 30–40 секунд.`,
        }),
        links: [{ label: `${f.t('nav.guide')} →`, href: '#/yoriqnoma' }],
      };

    case 'receipt':
      return {
        text: L(lang, {
          uz: `To‘lovdan so‘ng QR kodli elektron chek chiqadi. Uni istalgan vaqt **Bronlarim** bo‘limidan qayta ochish va chop etish mumkin.`,
          en: `After payment you get an e-receipt with a QR code. You can reopen and print it anytime from **My bookings**.`,
          ru: `После оплаты выдаётся электронный чек с QR-кодом. Его можно открыть и распечатать в любое время в **Мои брони**.`,
        }),
        links: [{ label: `${f.t('nav.bookings')} →`, href: '#/bronlarim' }],
      };

    case 'settings':
      return {
        text: L(lang, {
          uz: `Yuqori o‘ng burchakdagi ⚙️ tugmasi orqali tilni (o‘zbek, ingliz, rus), kunduzgi yoki tungi rejimni va faslni tanlaysiz. Fasl orqa fonni va effektlarni o‘zgartiradi: qishda qor, kuzda barglar, bahorda sakura.`,
          en: `Use the ⚙️ button in the top-right corner to choose the language (Uzbek, English, Russian), light or dark mode and the season. The season changes the background and effects: snow in winter, leaves in autumn, sakura in spring.`,
          ru: `Кнопка ⚙️ в правом верхнем углу: язык (узбекский, английский, русский), светлая или тёмная тема и время года. Сезон меняет фон и эффекты: зимой снег, осенью листья, весной сакура.`,
        }),
      };

    default:
      return {
        text: L(lang, {
          uz: `Kechirasiz, savolingizni to‘liq tushunmadim. Men studiya tanlash, narxlar, bo‘sh vaqt, manzil, to‘lov va obuna bo‘yicha yordam beraman.\n\n${EXAMPLES.uz}`,
          en: `Sorry, I didn’t quite get that. I can help with choosing a studio, prices, free times, locations, payment and plans.\n\n${EXAMPLES.en}`,
          ru: `Извините, не совсем понял вопрос. Я помогаю с выбором студии, ценами, свободным временем, адресами, оплатой и подпиской.\n\n${EXAMPLES.ru}`,
        }),
      };
  }
}

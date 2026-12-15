// Demo studiyalar. Nomlar, manzillar va narxlar namunaviy.
// Matnlar uch tilda; suratlar Higgsfield’da yaratilgan (src/data/media.generated.ts).
import type { Lang } from '../i18n/strings';
import { generatedImages } from './images.generated';
import { studioPhotos, type MediaImage } from './media.generated';

export type StudioType = 'foto' | 'video' | 'podkast';
export const STUDIO_TYPES: StudioType[] = ['foto', 'video', 'podkast'];

type L10n<T = string> = Record<Lang, T>;

export interface District {
  id: string;
  name: L10n;
  /** Tuman markazi taxminan: [kenglik, uzunlik]. */
  center: [number, number];
}

/** Toshkentning 12 tumani (markazlar xarita uchun taxminiy). */
export const DISTRICTS: District[] = [
  { id: 'bektemir', name: { uz: 'Bektemir', en: 'Bektemir', ru: 'Бектемир' }, center: [41.209, 69.334] },
  { id: 'chilonzor', name: { uz: 'Chilonzor', en: 'Chilanzar', ru: 'Чиланзар' }, center: [41.27, 69.198] },
  { id: 'mirobod', name: { uz: 'Mirobod', en: 'Mirabad', ru: 'Мирабад' }, center: [41.302, 69.292] },
  { id: 'mirzo-ulugbek', name: { uz: 'Mirzo Ulug‘bek', en: 'Mirzo Ulugbek', ru: 'Мирзо-Улугбек' }, center: [41.338, 69.336] },
  { id: 'olmazor', name: { uz: 'Olmazor', en: 'Almazar', ru: 'Алмазар' }, center: [41.353, 69.212] },
  { id: 'sergeli', name: { uz: 'Sergeli', en: 'Sergeli', ru: 'Сергели' }, center: [41.227, 69.221] },
  { id: 'shayxontohur', name: { uz: 'Shayxontohur', en: 'Shaykhantahur', ru: 'Шайхантахур' }, center: [41.326, 69.222] },
  { id: 'uchtepa', name: { uz: 'Uchtepa', en: 'Uchtepa', ru: 'Учтепа' }, center: [41.293, 69.165] },
  { id: 'yakkasaroy', name: { uz: 'Yakkasaroy', en: 'Yakkasaray', ru: 'Яккасарай' }, center: [41.28, 69.248] },
  { id: 'yangihayot', name: { uz: 'Yangihayot', en: 'Yangihayot', ru: 'Янгихаёт' }, center: [41.2, 69.23] },
  { id: 'yashnobod', name: { uz: 'Yashnobod', en: 'Yashnabad', ru: 'Яшнабад' }, center: [41.295, 69.34] },
  { id: 'yunusobod', name: { uz: 'Yunusobod', en: 'Yunusabad', ru: 'Юнусабад' }, center: [41.365, 69.285] },
];

export const getDistrict = (id: string) => DISTRICTS.find((d) => d.id === id);

export interface StudioPhoto extends MediaImage {
  /** Asosiy surat yuklanmasa ko‘rsatiladigan zaxira (loyiha ichidagi chizma). */
  fallback?: string;
}

export interface Studio {
  id: string;
  name: string;
  type: StudioType;
  districtId: string;
  address: L10n;
  coords: [number, number];
  pricePerHour: number; // so‘m
  highlight: L10n;
  description: L10n;
  area: number; // m²
  capacity: number; // kishi
  equipment: L10n<string[]>;
  /** Ish vaqti, soatlarda (masalan 9 → 09:00). */
  openHour: number;
  closeHour: number;
  images: StudioPhoto[];
}

function photos(id: string): StudioPhoto[] {
  const old = generatedImages[id] ?? [];
  const fresh = studioPhotos[id] ?? [];
  const list: StudioPhoto[] = fresh.map((p, i) => ({
    ...p,
    fallback: old[i] ? `studios/${old[i].file}-800.webp` : old[0] ? `studios/${old[0].file}-800.webp` : undefined,
  }));
  if (list.length > 0) return list;
  return old.map((o) => ({ src: `studios/${o.file}-800.webp`, color: o.color }));
}

export const studios: Studio[] = [
  {
    id: 'yorug-loft',
    name: 'Yorug‘ Loft',
    type: 'foto',
    districtId: 'mirzo-ulugbek',
    address: {
      uz: 'Buyuk Ipak Yo‘li ko‘chasi, 112-uy, 4-qavat',
      en: '112 Buyuk Ipak Yuli St, 4th floor',
      ru: 'ул. Буюк Ипак Йули, 112, 4 этаж',
    },
    coords: [41.3268, 69.3357],
    pricePerHour: 180_000,
    highlight: { uz: 'Tabiiy yorug‘lik', en: 'Natural light', ru: 'Естественный свет' },
    description: {
      uz: 'Katta derazali oq g‘ishtli loft. Kun bo‘yi yumshoq tabiiy yorug‘lik tushadi — portret, oilaviy va brend suratlari uchun qulay.',
      en: 'A white-brick loft with huge windows. Soft natural light all day long — great for portraits, family and brand shoots.',
      ru: 'Лофт с белым кирпичом и огромными окнами. Мягкий естественный свет весь день — для портретов, семейных и брендовых съёмок.',
    },
    area: 85,
    capacity: 8,
    equipment: {
      uz: ['2 ta softboks', 'Oq va bej fon rulonlari', 'Reflektor 110 sm', 'Kreslo va stullar', 'Grim stoli'],
      en: ['2 softboxes', 'White and beige backdrop rolls', '110 cm reflector', 'Armchair and stools', 'Makeup table'],
      ru: ['2 софтбокса', 'Белые и бежевые фоны', 'Отражатель 110 см', 'Кресло и стулья', 'Гримёрный стол'],
    },
    openHour: 9,
    closeHour: 21,
    images: photos('yorug-loft'),
  },
  {
    id: 'siklorama',
    name: 'Oq Siklorama',
    type: 'foto',
    districtId: 'yunusobod',
    address: { uz: 'Amir Temur shoh ko‘chasi, 108-uy', en: '108 Amir Temur Ave', ru: 'пр. Амира Темура, 108' },
    coords: [41.3445, 69.2848],
    pricePerHour: 220_000,
    highlight: { uz: 'Oq siklorama 6 m', en: '6 m white cyclorama', ru: 'Белая циклорама 6 м' },
    description: {
      uz: 'Burchaksiz oq siklorama va rangli fonlar to‘plami. Katalog, moda va mahsulot suratlari uchun tayyor yoritish sxemalari bor.',
      en: 'A seamless white cyclorama and a set of colour backdrops. Ready-made lighting setups for catalogue, fashion and product shoots.',
      ru: 'Бесшовная белая циклорама и набор цветных фонов. Готовые схемы света для каталожной, модной и предметной съёмки.',
    },
    area: 120,
    capacity: 12,
    equipment: {
      uz: ['Oktaboks 150 sm', 'Stripboks ×2', '7 xil rangli fon', 'Grim xonasi', 'Kiyim almashtirish joyi'],
      en: ['150 cm octabox', 'Stripbox ×2', '7 colour backdrops', 'Makeup room', 'Changing area'],
      ru: ['Октабокс 150 см', 'Стрипбокс ×2', '7 цветных фонов', 'Гримёрная', 'Примерочная'],
    },
    openHour: 8,
    closeHour: 22,
    images: photos('siklorama'),
  },
  {
    id: 'kadr-sahna',
    name: 'Kadr Sahna',
    type: 'video',
    districtId: 'chilonzor',
    address: { uz: 'Bunyodkor shoh ko‘chasi, 22-uy', en: '22 Bunyodkor Ave', ru: 'пр. Бунёдкор, 22' },
    coords: [41.2853, 69.2135],
    pricePerHour: 350_000,
    highlight: { uz: 'Yashil fon (xromakey)', en: 'Green screen (chroma key)', ru: 'Зелёный фон (хромакей)' },
    description: {
      uz: 'Uch devorli xromakey sahna, ferma yoritgichlari va boshqaruv xonasi. Reklama roliklari, intervyu va onlayn kurslar uchun.',
      en: 'A three-wall chroma key stage, truss lighting and a control room. For commercials, interviews and online courses.',
      ru: 'Трёхстенный хромакей, свет на фермах и аппаратная. Для рекламы, интервью и онлайн-курсов.',
    },
    area: 150,
    capacity: 15,
    equipment: {
      uz: ['Xromakey 8×5 m', 'Fermadagi LED projektorlar', 'Telesuflyor', '3 monitorli boshqaruv stoli', 'Shtativlar'],
      en: ['Chroma key 8×5 m', 'Truss-mounted LED lights', 'Teleprompter', '3-monitor control desk', 'Tripods'],
      ru: ['Хромакей 8×5 м', 'LED-прожекторы на фермах', 'Телесуфлёр', 'Пульт с 3 мониторами', 'Штативы'],
    },
    openHour: 10,
    closeHour: 22,
    images: photos('kadr-sahna'),
  },
  {
    id: 'neon-box',
    name: 'Neon Box',
    type: 'video',
    districtId: 'yakkasaroy',
    address: { uz: 'Shota Rustaveli ko‘chasi, 41-uy', en: '41 Shota Rustaveli St', ru: 'ул. Шота Руставели, 41' },
    coords: [41.2884, 69.2571],
    pricePerHour: 290_000,
    highlight: { uz: 'RGB LED yoritish', en: 'RGB LED lighting', ru: 'RGB LED-свет' },
    description: {
      uz: 'Qorong‘i xona, boshqariladigan RGB chiroqlar va neon halqa. Klip, reels va kreativ portret videolari uchun.',
      en: 'A dark room with controllable RGB lights and a neon ring. For music videos, reels and creative portrait videos.',
      ru: 'Тёмный зал, управляемый RGB-свет и неоновое кольцо. Для клипов, рилсов и креативных портретных видео.',
    },
    area: 70,
    capacity: 6,
    equipment: {
      uz: ['RGB LED panel devori', 'Neon halqa 1,5 m', 'Tuman mashinasi', 'Gimbal', 'Softboks'],
      en: ['RGB LED panel wall', '1.5 m neon ring', 'Fog machine', 'Gimbal', 'Softbox'],
      ru: ['Стена RGB LED-панелей', 'Неоновое кольцо 1,5 м', 'Дым-машина', 'Гимбал', 'Софтбокс'],
    },
    openHour: 12,
    closeHour: 23,
    images: photos('neon-box'),
  },
  {
    id: 'sado-podkast',
    name: 'Sado Podkast',
    type: 'podkast',
    districtId: 'mirobod',
    address: { uz: 'Nukus ko‘chasi, 7-uy', en: '7 Nukus St', ru: 'ул. Нукус, 7' },
    coords: [41.2952, 69.2732],
    pricePerHour: 150_000,
    highlight: { uz: 'Ovoz izolyatsiyasi', en: 'Sound insulation', ru: 'Звукоизоляция' },
    description: {
      uz: 'Akustik panellar bilan qoplangan tinch xona. Ikki kishilik suhbat, audiokitob va ovozli reklama yozish uchun.',
      en: 'A quiet room lined with acoustic panels. For two-person talks, audiobooks and voice-over ads.',
      ru: 'Тихая комната с акустическими панелями. Для разговоров вдвоём, аудиокниг и озвучки рекламы.',
    },
    area: 28,
    capacity: 3,
    equipment: {
      uz: ['2 ta dinamik mikrofon', 'Audio mikser', 'Studiya quloqchinlari', 'Akustik ko‘pik', 'Iliq chiroq'],
      en: ['2 dynamic microphones', 'Audio mixer', 'Studio headphones', 'Acoustic foam', 'Warm lamp'],
      ru: ['2 динамических микрофона', 'Аудиомикшер', 'Студийные наушники', 'Акустический поролон', 'Тёплая лампа'],
    },
    openHour: 9,
    closeHour: 21,
    images: photos('sado-podkast'),
  },
  {
    id: 'suhbat-xonasi',
    name: 'Suhbat Xonasi',
    type: 'podkast',
    districtId: 'shayxontohur',
    address: { uz: 'Navoiy ko‘chasi, 30-uy', en: '30 Navoi St', ru: 'ул. Навои, 30' },
    coords: [41.3218, 69.2453],
    pricePerHour: 260_000,
    highlight: { uz: '4 kamerali yozuv', en: '4-camera recording', ru: 'Запись на 4 камеры' },
    description: {
      uz: 'Kitob javonli shinam lounj. To‘rt kamera va mikrofonlar o‘rnatilgan — video-podkast va intervyuni darhol yozishni boshlash mumkin.',
      en: 'A cosy lounge with bookshelves. Four cameras and microphones are set up — start recording a video podcast or interview right away.',
      ru: 'Уютный лаунж с книжными полками. Четыре камеры и микрофоны уже установлены — можно сразу писать видеоподкаст или интервью.',
    },
    area: 55,
    capacity: 5,
    equipment: {
      uz: ['4 ta kamera', '4 ta mikrofon', 'Video mikser', 'Kreslolar va divan', 'Monitorlar devori'],
      en: ['4 cameras', '4 microphones', 'Video mixer', 'Armchairs and sofa', 'Monitor wall'],
      ru: ['4 камеры', '4 микрофона', 'Видеомикшер', 'Кресла и диван', 'Стена мониторов'],
    },
    openHour: 10,
    closeHour: 20,
    images: photos('suhbat-xonasi'),
  },
];

export function getStudio(id: string): Studio | undefined {
  return studios.find((s) => s.id === id);
}

export const districtName = (id: string, lang: Lang) => getDistrict(id)?.name[lang] ?? id;

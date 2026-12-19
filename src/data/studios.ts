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
  { id: 'mirobod', name: { uz: 'Mirobod', en: 'Mirabad', ru: 'Мирабад' }, center: [41.3, 69.279] },
  { id: 'mirzo-ulugbek', name: { uz: 'Mirzo Ulug‘bek', en: 'Mirzo Ulugbek', ru: 'Мирзо-Улугбек' }, center: [41.338, 69.336] },
  { id: 'olmazor', name: { uz: 'Olmazor', en: 'Almazar', ru: 'Алмазар' }, center: [41.353, 69.212] },
  { id: 'sergeli', name: { uz: 'Sergeli', en: 'Sergeli', ru: 'Сергели' }, center: [41.227, 69.221] },
  { id: 'shayxontohur', name: { uz: 'Shayxontohur', en: 'Shaykhantahur', ru: 'Шайхантахур' }, center: [41.326, 69.222] },
  { id: 'uchtepa', name: { uz: 'Uchtepa', en: 'Uchtepa', ru: 'Учтепа' }, center: [41.293, 69.165] },
  { id: 'yakkasaroy', name: { uz: 'Yakkasaroy', en: 'Yakkasaray', ru: 'Яккасарай' }, center: [41.28, 69.248] },
  { id: 'yangihayot', name: { uz: 'Yangihayot', en: 'Yangihayot', ru: 'Янгихаёт' }, center: [41.2, 69.23] },
  { id: 'yashnobod', name: { uz: 'Yashnobod', en: 'Yashnabad', ru: 'Яшнабад' }, center: [41.29, 69.358] },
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
  {
    id: 'bahor-studio',
    name: 'Bahor Studio',
    type: 'foto',
    districtId: 'olmazor',
    address: { uz: 'Farobiy ko‘chasi, 24-uy', en: '24 Farobiy St', ru: 'ул. Фараби, 24' },
    coords: [41.3478, 69.2185],
    pricePerHour: 140_000,
    highlight: { uz: 'Oilaviy va bolalar suratlari', en: 'Family & kids shoots', ru: 'Семейная и детская съёмка' },
    description: {
      uz: 'Pastel ranglardagi yorug‘ zal: arka fon, podium, divan va bolalar uchun aksessuarlar. Oilaviy, homiladorlik va bolalar fotosessiyalari uchun.',
      en: 'A bright pastel hall with an arch backdrop, a podium, a sofa and kids’ props. For family, maternity and children’s photo sessions.',
      ru: 'Светлый зал в пастельных тонах: арка, подиум, диван и детский реквизит. Для семейных, беременных и детских фотосессий.',
    },
    area: 60,
    capacity: 10,
    equipment: {
      uz: ['2 ta softboks', 'Beauty dish', 'Arka va pastel fonlar', 'Sharlar va bolalar aksessuarlari', 'Kiyim almashtirish joyi'],
      en: ['2 softboxes', 'Beauty dish', 'Arch and pastel backdrops', 'Balloons and kids’ props', 'Changing area'],
      ru: ['2 софтбокса', 'Портретная тарелка', 'Арка и пастельные фоны', 'Шары и детский реквизит', 'Примерочная'],
    },
    openHour: 9,
    closeHour: 20,
    images: photos('bahor-studio'),
  },
  {
    id: 'retro-xona',
    name: 'Retro Xona',
    type: 'foto',
    districtId: 'uchtepa',
    address: { uz: 'Lutfiy ko‘chasi, 9-uy', en: '9 Lutfiy St', ru: 'ул. Лутфи, 9' },
    coords: [41.2985, 69.1785],
    pricePerHour: 160_000,
    highlight: { uz: '70-yillar retro interyeri', en: '1970s retro interior', ru: 'Ретро-интерьер 70-х' },
    description: {
      uz: 'Ikki tayyor retro sahna: 70-yillar mehmonxonasi va eski oshxona. Vintage kiyimdagi suratlar, love story va brend kontenti uchun.',
      en: 'Two ready-made retro sets: a 1970s living room and an old-style kitchen. For vintage looks, love stories and brand content.',
      ru: 'Две готовые ретро-локации: гостиная 70-х и старая кухня. Для винтажных образов, love story и брендового контента.',
    },
    area: 50,
    capacity: 6,
    equipment: {
      uz: ['Frenel projektor', 'Iliq lampalar', 'Vinil pleyer va retro rekvizit', '2 ta interyer sahnasi', 'Grim stoli'],
      en: ['Fresnel spotlight', 'Warm tungsten lamps', 'Record player and retro props', '2 interior sets', 'Makeup table'],
      ru: ['Френелевский прожектор', 'Тёплые лампы', 'Проигрыватель и ретро-реквизит', '2 интерьерные локации', 'Гримёрный стол'],
    },
    openHour: 10,
    closeHour: 21,
    images: photos('retro-xona'),
  },
  {
    id: 'katta-pavilyon',
    name: 'Katta Pavilyon',
    type: 'video',
    districtId: 'sergeli',
    address: { uz: 'Yangi Sergeli ko‘chasi, 3-uy', en: '3 Yangi Sergeli St', ru: 'ул. Янги Сергели, 3' },
    coords: [41.2258, 69.2235],
    pricePerHour: 480_000,
    highlight: { uz: '300 m², avtomobil kiritsa bo‘ladi', en: '300 m², car-friendly', ru: '300 м², можно заехать на авто' },
    description: {
      uz: 'Shahardagi eng katta pavilyonlardan biri: baland shift, yoritish panjarasi, oq siklorama va avtomobil kiradigan darvoza. Kino, avto-reklama va katta jamoali suratga olishlar uchun.',
      en: 'One of the largest pavilions in town: high ceiling, lighting grid, white cyclorama and a gate wide enough for cars. For film, car commercials and big crews.',
      ru: 'Один из самых больших павильонов города: высокий потолок, световая решётка, белая циклорама и ворота для автомобиля. Для кино, авторекламы и больших команд.',
    },
    area: 300,
    capacity: 40,
    equipment: {
      uz: ['Yoritish panjarasi (LED)', 'HMI projektorlar', 'Oq siklorama 12 m', 'Dolli-relslar va kran', 'Grim va kiyim xonalari'],
      en: ['LED lighting grid', 'HMI fixtures', '12 m white cyclorama', 'Dolly track and crane', 'Makeup and wardrobe rooms'],
      ru: ['Световая решётка (LED)', 'HMI-приборы', 'Белая циклорама 12 м', 'Рельсы и операторский кран', 'Гримёрная и костюмерная'],
    },
    openHour: 8,
    closeHour: 22,
    images: photos('katta-pavilyon'),
  },
  {
    id: 'tam-studio',
    name: 'Ta’m Studio',
    type: 'foto',
    districtId: 'yangihayot',
    address: { uz: 'Yangi Hayot ko‘chasi, 18-uy', en: '18 Yangi Hayot St', ru: 'ул. Янги Хаёт, 18' },
    coords: [41.2042, 69.2365],
    pricePerHour: 170_000,
    highlight: { uz: 'Taom va mahsulot surati', en: 'Food & product shoots', ru: 'Фуд- и предметная съёмка' },
    description: {
      uz: 'Marmar stol, yuqoridan suratga olish uchun kamera ustuni va idish-tovoqlar to‘plami. Menyu, onlayn-do‘kon va marketpleys suratlari uchun.',
      en: 'A marble table, an overhead camera rig and a big collection of tableware. For menus, online shops and marketplace photos.',
      ru: 'Мраморный стол, штанга для съёмки сверху и большая коллекция посуды. Для меню, интернет-магазинов и маркетплейсов.',
    },
    area: 45,
    capacity: 5,
    equipment: {
      uz: ['Yuqoridan suratga olish ustuni', '2 ta stripboks', 'Marmar va yog‘och stollar', 'Idish-tovoq to‘plami', 'Kompyuterga ulangan kamera'],
      en: ['Overhead camera rig', '2 stripboxes', 'Marble and wood tables', 'Tableware collection', 'Tethered camera setup'],
      ru: ['Штанга для съёмки сверху', '2 стрипбокса', 'Мраморный и деревянный столы', 'Коллекция посуды', 'Съёмка с выводом на ноутбук'],
    },
    openHour: 9,
    closeHour: 20,
    images: photos('tam-studio'),
  },
  {
    id: 'ovoz-uyi',
    name: 'Ovoz Uyi',
    type: 'podkast',
    districtId: 'yashnobod',
    address: { uz: 'Mahtumquli ko‘chasi, 56-uy', en: '56 Makhtumkuli St', ru: 'ул. Махтумкули, 56' },
    coords: [41.2948, 69.3435],
    pricePerHour: 120_000,
    highlight: { uz: 'Vokal kabinasi va ovoz rejissyori', en: 'Vocal booth + sound engineer', ru: 'Вокальная кабина и звукорежиссёр' },
    description: {
      uz: 'Kichik vokal kabinasi va boshqaruv xonasi. Bir kishilik podkast, ovozli reklama, audiokitob va qo‘shiq yozish uchun; ovoz rejissyori yordam beradi.',
      en: 'A small vocal booth with a control room. For solo podcasts, voice-overs, audiobooks and vocals; a sound engineer is on hand.',
      ru: 'Небольшая вокальная кабина и аппаратная. Для сольных подкастов, озвучки, аудиокниг и записи вокала; помогает звукорежиссёр.',
    },
    area: 22,
    capacity: 3,
    equipment: {
      uz: ['Kondensator mikrofon', 'Audio interfeys', 'Studiya monitorlari', 'Mikser pulti', 'Akustik panellar'],
      en: ['Condenser microphone', 'Audio interface', 'Studio monitors', 'Mixing console', 'Acoustic panels'],
      ru: ['Конденсаторный микрофон', 'Аудиоинтерфейс', 'Студийные мониторы', 'Микшерный пульт', 'Акустические панели'],
    },
    openHour: 10,
    closeHour: 22,
    images: photos('ovoz-uyi'),
  },
  {
    id: 'tom-terasa',
    name: 'Tom Terasa',
    type: 'video',
    districtId: 'mirobod',
    address: { uz: 'Taras Shevchenko ko‘chasi, 21-uy, tom qavati', en: '21 Taras Shevchenko St, rooftop', ru: 'ул. Тараса Шевченко, 21, крыша' },
    coords: [41.3006, 69.2805],
    pricePerHour: 240_000,
    highlight: { uz: 'Ochiq tom, shahar manzarasi', en: 'Open rooftop, city view', ru: 'Открытая крыша, вид на город' },
    description: {
      uz: 'Shahar va tog‘lar ko‘rinadigan ochiq tom-terasa: yog‘och pol, gulchambar chiroqlar va lounj mebel. Kun botishidagi klip, reels va love story uchun.',
      en: 'An open rooftop terrace with city and mountain views: wooden deck, string lights and lounge furniture. For sunset clips, reels and love stories.',
      ru: 'Открытая терраса на крыше с видом на город и горы: деревянный настил, гирлянды и лаунж-мебель. Для клипов на закате, рилсов и love story.',
    },
    area: 90,
    capacity: 12,
    equipment: {
      uz: ['LED panel', 'RGB naychali chiroqlar', 'Gimbal', 'Lounj mebel', 'Gulchambar chiroqlar'],
      en: ['LED panel', 'RGB tube lights', 'Gimbal', 'Lounge furniture', 'String lights'],
      ru: ['LED-панель', 'RGB-трубки', 'Гимбал', 'Лаунж-мебель', 'Гирлянды'],
    },
    openHour: 15,
    closeHour: 23,
    images: photos('tom-terasa'),
  },
];

export function getStudio(id: string): Studio | undefined {
  return studios.find((s) => s.id === id);
}

export const districtName = (id: string, lang: Lang) => getDistrict(id)?.name[lang] ?? id;

// "Yo‘riqnoma" pleylisti: 7 ta ovozli video (ElevenLabs ovozi, sayt skrinshotlari).
//   src    — saytning o‘zidagi nusxa (YouTube uslubidagi pleyerda ochiladi);
//   drive  — Google Drive’dagi asl fayl (hamma uchun havola orqali ochiq).
// Videolarni qayta yig‘ish: guide/ papkasidagi skriptlar (README’ga qarang).
import type { StringKey } from '../i18n/strings';

export interface GuideVideo {
  n: number;
  key: StringKey;
  src: string;
  poster: string;
  thumb: string;
  drive: string;
  /** soniya */
  duration: number;
}

const DRIVE_IDS = [
  '18rsKWNAmPE4sJ4haj9EO_aag0Dq3A_7o',
  '1RsoP7lwCX_RpO3E69OjMGzc2K7OrHRrg',
  '1wU-kyXfrpSv94QF6WL2R_SLRkYKQBeQ7',
  '1k-bxbcrLrM3cq3FlwvjV_7HvIxvDtM9B',
  '1NdyNGtHZ5-eoDRsLPLoZC4CSAXAMnXEj',
  '13Epjj_dAdoeMonyBEQSZCg94ywAjtudY',
  '1B8LJR8E8XB4ybdUxVt-n-Rud0z6qEFb5',
];
const DURATIONS = [39, 40, 40, 35, 31, 32, 27];

export const GUIDE_DRIVE_FOLDER = 'https://drive.google.com/drive/folders/1k8PoGR_gDXMhzX7jbIA9JsLvufVDaHFY';
export const GUIDE_PUBLISHED = '2026-12-15';

export const GUIDE_VIDEOS: GuideVideo[] = DRIVE_IDS.map((id, i) => {
  const nn = String(i + 1).padStart(2, '0');
  return {
    n: i + 1,
    key: `guide.v${i + 1}` as StringKey,
    src: `media/guide/${nn}.mp4`,
    poster: `media/guide/${nn}.jpg`,
    thumb: `media/guide/${nn}-sm.jpg`,
    drive: `https://drive.google.com/file/d/${id}/view`,
    duration: DURATIONS[i],
  };
});

/** URL’dagi ?v= qiymatidan video tartib raqami (1…7); noto‘g‘ri bo‘lsa — 1. */
export function guideIndex(v: string | null): number {
  const n = Number(v);
  return Number.isInteger(n) && n >= 1 && n <= GUIDE_VIDEOS.length ? n : 1;
}

// "Yo‘riqnoma" videosi sozlamalari.
//   src: loyihadagi fayl (masalan 'media/guide.mp4') — YouTube uslubidagi o‘z pleyerimizda ochiladi;
//        yoki Google Drive havolasi — Drive pleyeri orqali ko‘rsatiladi.
//   Bo‘sh qolsa, "Video tez orada" ekrani chiqadi.
//   chapters: bo‘limlar boshlanish vaqti (soniya). Video tayyor bo‘lgach to‘ldiriladi.
import type { StringKey } from '../i18n/strings';

export const GUIDE_VIDEO = {
  src: '' as string,
  poster: '' as string,
  published: '2026-12-15',
  chapters: [
    { key: 'guide.step1', at: null },
    { key: 'guide.step2', at: null },
    { key: 'guide.step3', at: null },
    { key: 'guide.step4', at: null },
    { key: 'guide.step5', at: null },
    { key: 'guide.step6', at: null },
  ] as { key: StringKey; at: number | null }[],
};

/** Google Drive havolasidan fayl ID’sini ajratish. */
export function driveId(url: string): string | null {
  const m = url.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:export=\w+&)?id=)([\w-]{10,})/);
  return m ? m[1] : null;
}

// Qoida kodlarini foydalanuvchiga tushunarli matnga aylantirish (joriy tilda).
import type { Formatters } from '../i18n';
import type { InvalidCode, StudioHours, TimeRange } from './rules';

export function invalidMessage(f: Formatters, code: InvalidCode, studio: StudioHours, range: TimeRange): string {
  switch (code) {
    case 'past':
      return f.t('booking.inv.past', { time: f.time(range.start) });
    case 'before-open':
      return f.t('booking.inv.beforeOpen', { time: f.time(studio.openHour * 60) });
    case 'after-close': {
      const maxHours = Math.max(0, studio.closeHour - range.start / 60);
      const base = f.t('booking.inv.afterClose', { range: f.range(range.start, range.end), time: f.time(studio.closeHour * 60) });
      return maxHours >= 1 ? `${base} ${f.t('booking.inv.afterCloseHint', { time: f.time(range.start), n: maxHours })}` : base;
    }
    case 'invalid-duration':
      return f.t('booking.inv.duration');
  }
}

import { useEffect, useRef } from 'react';
import { useI18n } from '../../i18n';
import { parseISODate, type ISODate } from '../../lib/dates';

interface Props {
  dates: ISODate[];
  today: ISODate;
  value: ISODate;
  onChange: (d: ISODate) => void;
}

export function DatePicker({ dates, today, value, onChange }: Props) {
  const f = useI18n();
  const listRef = useRef<HTMLDivElement>(null);

  // Tanlangan sana ko‘rinib turishi uchun (masalan, URL’dan kelganda).
  useEffect(() => {
    const box = listRef.current;
    const el = box?.querySelector<HTMLElement>('input:checked')?.parentElement;
    if (el && box) {
      const left = el.offsetLeft - box.offsetLeft - 8;
      if (left < box.scrollLeft || left + el.offsetWidth > box.scrollLeft + box.clientWidth) box.scrollLeft = left;
    }
  }, [value]);

  return (
    <fieldset className="field">
      <legend className="field__label">{f.t('booking.date')}</legend>
      <div className="date-strip" ref={listRef}>
        {dates.map((iso) => {
          const d = parseISODate(iso);
          const rel = f.relDay(iso, today);
          return (
            <label key={iso} className="date-chip" title={f.dateLong(iso)}>
              <input
                type="radio"
                name="date"
                value={iso}
                checked={value === iso}
                onChange={() => onChange(iso)}
                aria-label={`${rel ? `${rel}, ` : ''}${f.dateLong(iso)}`}
              />
              <span className="date-chip__top">{rel ?? f.weekdayShort(d)}</span>
              <span className="date-chip__day">{d.getDate()}</span>
              <span className="date-chip__month">{f.monthShort(d)}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

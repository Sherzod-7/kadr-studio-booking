import { SLOT_STEP_MINUTES, slotState, type Booking, type SlotState } from '../../booking/rules';
import type { Studio } from '../../data/studios';
import { useI18n } from '../../i18n';
import type { ISODate } from '../../lib/dates';

interface Props {
  studio: Studio;
  date: ISODate;
  busy: Booking[] | null;
  now: Date;
  value: number | null;
  onChange: (start: number) => void;
}

const STATE_ICON: Record<SlotState | 'selected', string> = { free: '', busy: '✕', past: '–', closed: '–', selected: '✓' };

export function TimeGrid({ studio, date, busy, now, value, onChange }: Props) {
  const f = useI18n();
  const starts: number[] = [];
  for (let m = studio.openHour * 60; m < studio.closeHour * 60; m += SLOT_STEP_MINUTES) starts.push(m);
  const states = starts.map((m) => (busy ? slotState(studio, date, m, busy, now) : null));
  const freeCount = states.filter((s) => s === 'free').length;

  return (
    <fieldset className="field">
      <legend className="field__label">{f.t('booking.start')}</legend>
      <ul className="legend" aria-hidden="true">
        <li><span className="legend__swatch legend__swatch--free" />{f.t('booking.legend.free')}</li>
        <li><span className="legend__swatch legend__swatch--selected">✓</span>{f.t('booking.legend.selected')}</li>
        <li><span className="legend__swatch legend__swatch--busy">✕</span>{f.t('booking.legend.busy')}</li>
      </ul>
      {busy === null ? (
        <p className="muted" role="status">{f.t('booking.loadingBusy')}</p>
      ) : (
        <>
          {freeCount === 0 && (
            <p className="inline-warning" role="status">{f.t('booking.noFree')}</p>
          )}
          <div className="time-grid">
            {starts.map((m, i) => {
              const st = states[i] as SlotState;
              const selected = value === m && st === 'free';
              const key = selected ? 'selected' : st;
              const text = f.t(`booking.state.${key}`);
              return (
                <label key={m} className={`slot slot--${key}`}>
                  <input
                    type="radio"
                    name="start"
                    value={m}
                    checked={selected}
                    disabled={st !== 'free'}
                    onChange={() => onChange(m)}
                    aria-label={`${f.time(m)}, ${text.toLowerCase()}`}
                  />
                  <span className="slot__time">{f.time(m)}</span>
                  <span className="slot__state">
                    {STATE_ICON[key] && <span aria-hidden="true">{STATE_ICON[key]} </span>}
                    {text}
                  </span>
                </label>
              );
            })}
          </div>
        </>
      )}
    </fieldset>
  );
}

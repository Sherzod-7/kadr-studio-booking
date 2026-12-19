import { useEffect, useMemo, useRef, useState } from 'react';
import { PLAN_DISCOUNT, useSession } from '../../auth/auth';
import { invalidMessage } from '../../booking/messages';
import { bookingRepository } from '../../booking/repository';
import {
  ALLOWED_DURATIONS,
  slotState,
  toRange,
  validateRequest,
  type BookingDecision,
  type BookingRequest,
  type TimeRange,
} from '../../booking/rules';
import type { Studio } from '../../data/studios';
import { useBusy, useNow } from '../../hooks/useBookings';
import { useI18n } from '../../i18n';
import { addDays, isValidISODate, toISODate, type ISODate } from '../../lib/dates';
import { href, replace, useLocation } from '../../lib/router';
import { CheckoutModal } from '../checkout/CheckoutModal';
import { Icon } from '../ui/Icon';
import { DatePicker } from './DatePicker';
import { TimeGrid } from './TimeGrid';

const DAYS_AHEAD = 14;

type Conflict = Extract<BookingDecision, { status: 'conflict' }>;
type Result =
  | { kind: 'conflict'; decision: Conflict }
  | { kind: 'invalid'; message: string }
  | { kind: 'error'; message: string };

function parseTime(v: string | null): number | null {
  const m = v?.match(/^(\d{1,2}):00$/);
  return m ? Number(m[1]) * 60 : null;
}

function defaultDate(studio: Studio, now: Date): ISODate {
  const today = toISODate(now);
  const lastStart = new Date(now);
  lastStart.setHours(studio.closeHour - 1, 0, 0, 0);
  return now < lastStart ? today : addDays(today, 1);
}

export function BookingPanel({ studio }: { studio: Studio }) {
  const f = useI18n();
  const now = useNow();
  const today = toISODate(now);
  const { query } = useLocation();
  const session = useSession();
  const percent = PLAN_DISCOUNT[session?.user.plan ?? 'free'];

  // Boshlang‘ich tanlov URL’dan olinadi — sahifa yangilansa ham saqlanadi.
  const [date, setDate] = useState<ISODate>(() => {
    const q = query.get('sana');
    return isValidISODate(q) && q >= today ? q : defaultDate(studio, now);
  });
  const [start, setStart] = useState<number | null>(() => parseTime(query.get('vaqt')));
  const [duration, setDuration] = useState<number>(() => {
    const d = Number(query.get('soat'));
    return (ALLOWED_DURATIONS as readonly number[]).includes(d) ? d : 1;
  });
  const [result, setResult] = useState<Result | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [checkout, setCheckout] = useState<BookingRequest | null>(null);
  const submitRef = useRef<HTMLButtonElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  const busy = useBusy(studio.id, date);
  const dates = useMemo(() => Array.from({ length: DAYS_AHEAD }, (_, i) => addDays(today, i)), [today]);

  // Tanlovni URL’ga yozib boramiz (tarixga yangi yozuv qo‘shmasdan).
  useEffect(() => {
    // Bron tasdiqlanib natija sahifasiga o‘tilgan bo‘lsa, URL’ga tegmaymiz.
    if (!window.location.hash.startsWith(`#/studiya/${studio.id}`)) return;
    replace(href(`/studiya/${studio.id}`, { sana: date, vaqt: start !== null ? f.time(start) : undefined, soat: duration }));
    // f.time tilga bog‘liq emas — faqat qiymatlar o‘zgarganda yozamiz.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [studio.id, date, start, duration]);

  // Sana o‘zgarganda tanlangan soat yangi kunda band yoki o‘tgan bo‘lsa — tozalanadi.
  useEffect(() => {
    if (start === null || !busy) return;
    if (slotState(studio, date, start, busy, now) !== 'free') setStart(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date, busy]);

  const clearFeedback = () => {
    setResult(null);
    setNotice(null);
  };

  const range: TimeRange | null = start !== null ? toRange(start, duration) : null;
  const subtotal = studio.pricePerHour * duration;
  const total = subtotal - Math.round((subtotal * percent) / 100);
  const invalid = start !== null ? validateRequest({ studioId: studio.id, date, start, durationHours: duration }, studio, now) : null;
  const canSubmit = start !== null && !invalid && !submitting;

  const showConflict = (decision: Conflict) => {
    setResult({ kind: 'conflict', decision });
    requestAnimationFrame(() => resultRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }));
  };

  // 1-qadam: vaqt hali bo‘shligini tekshiramiz, keyin to‘lov oynasini ochamiz.
  async function submit() {
    if (start === null) return;
    const req: BookingRequest = { studioId: studio.id, date, start, durationHours: duration };
    setSubmitting(true);
    setNotice(null);
    try {
      const res = await bookingRepository.check(req);
      if (res.status === 'accepted') {
        setResult(null);
        setCheckout(req);
      } else if (res.status === 'conflict') showConflict(res);
      else setResult({ kind: 'invalid', message: invalidMessage(f, res.code, studio, res.range) });
    } catch {
      setResult({ kind: 'error', message: f.t('booking.err.save') });
    } finally {
      setSubmitting(false);
    }
  }

  function applySuggestion(s: TimeRange) {
    setStart(s.start);
    setResult(null);
    setNotice(f.t('booking.changed', { range: f.range(s.start, s.end) }));
    requestAnimationFrame(() => submitRef.current?.focus());
  }

  return (
    <section className="booking glass" id="bron" aria-labelledby="bron-title" tabIndex={-1}>
      <div className="booking__head">
        <h2 id="bron-title">{f.t('booking.title')}</h2>
        <p className="price">
          <strong>{f.price(studio.pricePerHour)}</strong> <span>{f.t('common.perHour')}</span>
        </p>
      </div>
      <p className="booking__hours">
        <Icon name="clock" size={16} /> {f.t('booking.hours', { from: f.time(studio.openHour * 60), to: f.time(studio.closeHour * 60) })}
      </p>

      <DatePicker
        dates={dates}
        today={today}
        value={date}
        onChange={(d) => {
          setDate(d);
          clearFeedback();
        }}
      />

      <TimeGrid
        studio={studio}
        date={date}
        busy={busy}
        now={now}
        value={start}
        onChange={(m) => {
          setStart(m);
          clearFeedback();
        }}
      />

      <fieldset className="field">
        <legend className="field__label">{f.t('booking.duration')}</legend>
        <div className="seg seg--3">
          {ALLOWED_DURATIONS.map((d) => (
            <label key={d} className="seg__item">
              <input
                type="radio"
                name="duration"
                value={d}
                checked={duration === d}
                onChange={() => {
                  setDuration(d);
                  clearFeedback();
                }}
              />
              <span>{f.duration(d)}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="summary glass-inset" aria-live="polite">
        {range ? (
          <>
            <p className="summary__date">{f.dateFriendly(date, now)}</p>
            <p className="summary__main">
              {f.range(range.start, range.end)} · {f.price(total)}
            </p>
            <p className="summary__calc">
              {f.duration(duration)} × {f.price(studio.pricePerHour)}
              {percent > 0 && (
                <span className="summary__discount">
                  {' '}
                  · {f.t('booking.discountNote', { plan: session?.user.plan === 'pro' ? 'Pro' : 'Standard', p: percent })}
                </span>
              )}
            </p>
          </>
        ) : (
          <p className="summary__empty">{f.t('booking.empty')}</p>
        )}
        {invalid && range && (
          <p className="inline-warning" role="status">
            {invalidMessage(f, invalid, studio, range)}
          </p>
        )}
        {notice && <p className="inline-note">{notice}</p>}
      </div>

      <button ref={submitRef} type="button" className="btn btn--primary btn--block btn--lg" disabled={!canSubmit} onClick={submit}>
        {submitting ? f.t('booking.checking') : f.t('booking.submit')}
      </button>

      {result && (
        <div ref={resultRef} className={`result result--${result.kind} pop-in`} role="alert">
          {result.kind === 'conflict' ? (
            <ConflictMessage decision={result.decision} duration={duration} total={total} onPick={applySuggestion} />
          ) : (
            <p>{result.message}</p>
          )}
        </div>
      )}

      <CheckoutModal
        open={checkout !== null}
        onClose={() => setCheckout(null)}
        studio={studio}
        request={checkout}
        onConflict={(d) => {
          setResult(null);
          setNotice(f.t('checkout.slotTaken'));
          showConflict(d);
        }}
      />
    </section>
  );
}

function ConflictMessage({ decision, duration, total, onPick }: { decision: Conflict; duration: number; total: number; onPick: (r: TimeRange) => void }) {
  const f = useI18n();
  const { range, conflicts, suggestions } = decision;
  const busyText = conflicts.map((c) => f.range(c.start, c.end)).join(', ');
  return (
    <>
      <p className="result__title">
        <span aria-hidden="true">✕ </span>
        {f.t('booking.conflict.title')}
      </p>
      <p>{f.t('booking.conflict.text', { range: f.range(range.start, range.end), busy: busyText })}</p>
      {suggestions.length > 0 ? (
        <>
          <p className="result__sub">{f.t('booking.conflict.sub', { d: f.duration(duration) })}</p>
          <div className="suggestions">
            {suggestions.map((s, i) => (
              <button key={s.start} type="button" className={`btn ${i === 0 ? 'btn--secondary' : 'btn--ghost'} suggestion`} onClick={() => onPick(s)}>
                <span className="suggestion__time">{f.range(s.start, s.end)}</span>
                <span className="suggestion__price">{f.price(total)}</span>
                {i === 0 && <span className="suggestion__tag">{f.t('booking.nearest')}</span>}
              </button>
            ))}
          </div>
        </>
      ) : (
        <p className="result__sub">{f.t('booking.conflict.none', { d: f.duration(duration) })}</p>
      )}
    </>
  );
}

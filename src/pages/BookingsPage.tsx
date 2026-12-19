import { useState } from 'react';
import { bookingRepository } from '../booking/repository';
import type { Booking } from '../booking/rules';
import { StudioImage } from '../components/StudioImage';
import { Icon } from '../components/ui/Icon';
import { getStudio } from '../data/studios';
import { useMyBookings, useNow } from '../hooks/useBookings';
import { useI18n } from '../i18n';
import { toDateTime } from '../lib/dates';
import { href } from '../lib/router';

export function BookingsPage() {
  const f = useI18n();
  const mine = useMyBookings();
  const now = useNow();
  const [resetDone, setResetDone] = useState(false);

  const upcoming = mine?.filter((b) => toDateTime(b.date, b.end) > now) ?? [];
  const past = (mine?.filter((b) => toDateTime(b.date, b.end) <= now) ?? []).reverse();

  return (
    <div className="container narrow bookings">
      <div className="page-head bounce-in">
        <h1 tabIndex={-1} data-page-title>
          {f.t('bookings.title')}
        </h1>
        <p className="muted">{f.t('bookings.lead')}</p>
      </div>

      {mine === null ? null : mine.length === 0 ? (
        <div className="empty glass bounce-in">
          <Icon name="calendar" size={36} />
          <p className="empty__title">{f.t('bookings.empty')}</p>
          <a className="btn btn--primary" href={href('/')}>
            {f.t('bookings.choose')}
          </a>
        </div>
      ) : (
        <>
          <section aria-labelledby="upcoming">
            <h2 id="upcoming" className="section-title">
              {f.t('bookings.upcoming', { n: upcoming.length })}
            </h2>
            {upcoming.length === 0 ? (
              <p className="muted">{f.t('bookings.noUpcoming')}</p>
            ) : (
              <ul className="booking-list">
                {upcoming.map((b, i) => (
                  <BookingItem key={b.id} booking={b} index={i} />
                ))}
              </ul>
            )}
          </section>
          {past.length > 0 && (
            <section aria-labelledby="past">
              <h2 id="past" className="section-title">
                {f.t('bookings.past', { n: past.length })}
              </h2>
              <ul className="booking-list booking-list--past">
                {past.map((b, i) => (
                  <BookingItem key={b.id} booking={b} past index={i} />
                ))}
              </ul>
            </section>
          )}
        </>
      )}

      <section className="demo-box glass" aria-labelledby="demo-title">
        <h2 id="demo-title">{f.t('bookings.demoTitle')}</h2>
        <p>{f.t('bookings.demoText')}</p>
        <div className="demo-box__actions">
          <button
            type="button"
            className="btn btn--ghost"
            onClick={async () => {
              await bookingRepository.resetDemo();
              setResetDone(true);
            }}
          >
            {f.t('bookings.reset')}
          </button>
          <a className="btn btn--ghost" href={href('/studiya/yorug-loft')}>
            {f.t('bookings.loft')}
          </a>
        </div>
        {resetDone && (
          <p className="inline-note" role="status">
            {f.t('bookings.resetDone')}
          </p>
        )}
      </section>
    </div>
  );
}

function BookingItem({ booking, past = false, index }: { booking: Booking; past?: boolean; index: number }) {
  const f = useI18n();
  const studio = getStudio(booking.studioId);
  const [confirming, setConfirming] = useState(false);
  return (
    <li className="booking-item glass bounce-in" data-morph={`booking-${booking.id}`} style={{ animationDelay: `${Math.min(index, 6) * 60}ms` }}>
      {studio && <StudioImage image={studio.images[0]} alt="" sizes="112px" className="booking-item__media" />}
      <div className="booking-item__body">
        <a className="booking-item__title" href={href(`/studiya/${booking.studioId}`)}>
          {studio?.name ?? booking.studioId}
        </a>
        <p>{f.dateFriendly(booking.date)}</p>
        <p className="booking-item__time">
          {f.range(booking.start, booking.end)} · {f.price(booking.total)}
          {booking.payment && <span className="paid-chip">✓ {f.t('receipt.paid')}</span>}
        </p>
        <div className="booking-item__actions">
          {booking.payment && (
            <a className="btn btn--secondary btn--sm" href={href(`/bron/${booking.id}`)}>
              {f.t('receipt.view')}
            </a>
          )}
          {!past &&
            (confirming ? (
              <>
                <span className="muted">{f.t('bookings.cancelAsk')}</span>
                <button type="button" className="btn btn--danger btn--sm" onClick={() => bookingRepository.cancel(booking.id)}>
                  {f.t('bookings.cancelYes')}
                </button>
                <button type="button" className="btn btn--ghost btn--sm" onClick={() => setConfirming(false)}>
                  {f.t('bookings.cancelNo')}
                </button>
              </>
            ) : (
              <button type="button" className="btn btn--ghost btn--sm" onClick={() => setConfirming(true)}>
                {f.t('bookings.cancel')}
              </button>
            ))}
        </div>
      </div>
    </li>
  );
}

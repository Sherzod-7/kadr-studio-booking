// To‘lovdan keyingi sahifa: muvaffaqiyat belgisi va QR kodli elektron chek.
import { playSfx } from '../sfx/sfx';
import QRCode from 'qrcode';
import { useEffect, useState } from 'react';
import { bookingRepository } from '../booking/repository';
import type { Booking } from '../booking/rules';
import { Icon } from '../components/ui/Icon';
import { districtName, getStudio } from '../data/studios';
import { useI18n } from '../i18n';
import { href, useLocation } from '../lib/router';
import { NotFoundPage } from './NotFoundPage';

function receiptUrl(b: Booking) {
  const base = `${window.location.origin}${window.location.pathname}`;
  return `${base}#/bron/${encodeURIComponent(b.id)}?chek=${encodeURIComponent(b.payment?.receiptNo ?? '')}`;
}

export function ReceiptPage({ id }: { id: string }) {
  const f = useI18n();
  const { query } = useLocation();
  const fresh = query.get('yangi') === '1';
  const [booking, setBooking] = useState<Booking | null | undefined>(undefined);
  const [qr, setQr] = useState<string>('');

  useEffect(() => {
    let alive = true;
    bookingRepository.getMine(id).then((b) => alive && setBooking(b ?? null));
    return () => {
      alive = false;
    };
  }, [id]);

  // To‘lovdan so‘ng chek birinchi marta ochilganda — chek tovushi (sahifa yangilansa qaytarilmaydi).
  useEffect(() => {
    if (!fresh || !booking) return;
    const key = `kadr.receiptSfx.${booking.id}`;
    try {
      if (window.sessionStorage.getItem(key)) return;
      window.sessionStorage.setItem(key, '1');
    } catch {
      /* majburiy emas */
    }
    playSfx('receipt');
  }, [fresh, booking]);

  useEffect(() => {
    if (!booking?.payment) return;
    let alive = true;
    QRCode.toString(receiptUrl(booking), { type: 'svg', margin: 0, errorCorrectionLevel: 'M', color: { dark: '#111111', light: '#ffffff' } })
      .then((svg) => alive && setQr(svg))
      .catch(() => alive && setQr(''));
    return () => {
      alive = false;
    };
  }, [booking]);

  if (booking === undefined) return <div className="container narrow" aria-busy="true" />;
  if (booking === null) return <NotFoundPage text={f.t('receipt.notFound')} />;

  const studio = getStudio(booking.studioId);
  const p = booking.payment;
  const c = booking.customer;
  const hours = (booking.end - booking.start) / 60;
  const methodLabel = p ? f.t(`pay.${p.method}`) : '';

  return (
    <div className="container narrow receipt-page">
      <div className="receipt-hero bounce-in">
        <div className={`success-badge ${fresh ? 'is-fresh' : ''}`} aria-hidden="true">
          <Icon name="check" size={40} />
        </div>
        <h1 tabIndex={-1} data-page-title>
          {p ? f.t('receipt.success') : studio?.name}
        </h1>
      </div>

      {!p ? (
        <div className="empty glass">
          <p>{f.t('receipt.noPayment')}</p>
          <p>
            {f.dateFriendly(booking.date)} · {f.range(booking.start, booking.end)} · {f.price(booking.total)}
          </p>
        </div>
      ) : (
        <article className="receipt glass-paper bounce-in" aria-labelledby="receipt-title" data-morph={`booking-${booking.id}`}>
          <header className="receipt__head">
            <div className="receipt__brand">
              <span className="logo__mark" aria-hidden="true" />
              <div>
                <strong>Kadr Studio</strong>
                <small>{f.t('receipt.title')}</small>
              </div>
            </div>
            <span className="receipt__stamp">{f.t('receipt.paid')}</span>
          </header>
          <h2 id="receipt-title" className="sr-only">
            {f.t('receipt.title')}
          </h2>
          <dl className="receipt__rows">
            <Row k={f.t('receipt.no')} v={p.receiptNo} mono />
            <Row k={f.t('receipt.issued')} v={f.dateTime(new Date(p.paidAt))} />
            {c && <Row k={f.t('receipt.customer')} v={`${c.firstName} ${c.lastName}`} />}
            {c && <Row k={f.t('receipt.phone')} v={c.phone.replace(/^\+998(\d{2})(\d{3})(\d{2})(\d{2})$/, '+998 $1 $2-$3-$4')} />}
          </dl>
          <hr className="receipt__cut" />
          <dl className="receipt__rows">
            <Row k={f.t('receipt.studio')} v={studio?.name ?? booking.studioId} strong />
            {studio && <Row k={f.t('receipt.address')} v={`${districtName(studio.districtId, f.lang)}, ${studio.address[f.lang]}`} />}
            <Row k={f.t('receipt.date')} v={f.dateLong(booking.date)} />
            <Row k={f.t('receipt.time')} v={f.range(booking.start, booking.end)} />
            <Row k={f.t('receipt.duration')} v={f.duration(hours)} />
            {studio && <Row k={f.t('receipt.price')} v={f.price(studio.pricePerHour)} />}
          </dl>
          <hr className="receipt__cut" />
          <dl className="receipt__rows">
            <Row k={f.t('receipt.subtotal')} v={f.price(p.subtotal)} />
            {p.discount > 0 && <Row k={`${f.t('receipt.discount')} (${p.plan === 'pro' ? 'Pro' : 'Standard'}, ${p.discountPercent}%)`} v={`−${f.price(p.discount)}`} />}
            <div className="receipt__total">
              <dt>{f.t('receipt.total')}</dt>
              <dd>{f.price(p.total)}</dd>
            </div>
            <Row k={f.t('receipt.method')} v={`${methodLabel} · ${p.masked}`} />
            <Row k={f.t('receipt.txn')} v={p.txnId} mono />
            <Row k={f.t('receipt.status')} v={`✓ ${f.t('receipt.paid')}`} ok />
          </dl>
          <div className="receipt__qr">
            {qr ? <div className="qr" role="img" aria-label="QR" dangerouslySetInnerHTML={{ __html: qr }} /> : <div className="qr qr--empty" />}
            <p>{f.t('receipt.qr')}</p>
          </div>
          <p className="receipt__demo">{f.t('receipt.demo')}</p>
        </article>
      )}

      <div className="receipt-actions no-print">
        {p && (
          <button type="button" className="btn btn--ghost" onClick={() => window.print()}>
            <Icon name="print" size={18} /> {f.t('receipt.print')}
          </button>
        )}
        <a className="btn btn--primary" href={href('/bronlarim')}>
          {f.t('receipt.toBookings')}
        </a>
      </div>
    </div>
  );
}

function Row({ k, v, mono, strong, ok }: { k: string; v: string; mono?: boolean; strong?: boolean; ok?: boolean }) {
  return (
    <div className={`receipt__row ${ok ? 'is-ok' : ''}`}>
      <dt>{k}</dt>
      <dd className={mono ? 'mono' : undefined}>{strong ? <strong>{v}</strong> : v}</dd>
    </div>
  );
}

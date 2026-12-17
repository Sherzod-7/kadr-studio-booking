// Bronni rasmiylashtirish: 1) ism, familiya, telefon → 2) to‘lov (Click, bank kartasi, Google Pay) → 3) chek.
// Bu DEMO: hech qanday haqiqiy to‘lov yo‘q, karta ma’lumotlari hech qayerga yuborilmaydi va saqlanmaydi
// (bronga faqat yashirilgan oxirgi 4 raqam yoziladi).
import { useEffect, useId, useLayoutEffect, useRef, useState, type FormEvent } from 'react';
import { PLAN_DISCOUNT, useSession, type Plan } from '../../auth/auth';
import { bookingRepository } from '../../booking/repository';
import type { BookingDecision, BookingRequest, Customer, Payment, PaymentMethod } from '../../booking/rules';
import { toRange } from '../../booking/rules';
import type { Studio } from '../../data/studios';
import { useI18n } from '../../i18n';
import { href, navigate } from '../../lib/router';
import { Icon } from '../ui/Icon';
import { playSfx } from '../../sfx/sfx';
import { Modal } from '../ui/Modal';
import { cardBrand, formatCard, formatExpiry, formatPhone, isNameValid, maskCard, maskPhone, phoneDigits, validExpiry } from './format';

type Conflict = Extract<BookingDecision, { status: 'conflict' }>;

interface Props {
  open: boolean;
  onClose: () => void;
  studio: Studio;
  request: BookingRequest | null;
  onConflict: (d: Conflict) => void;
}

const DRAFT_KEY = 'kadr.customer.v1';
function loadDraft(): Partial<Customer> {
  try {
    return JSON.parse(window.localStorage.getItem(DRAFT_KEY) ?? '{}') as Partial<Customer>;
  } catch {
    return {};
  }
}

const rand = (n: number) => Array.from({ length: n }, () => Math.floor(Math.random() * 10)).join('');

export function CheckoutModal({ open, onClose, studio, request, onConflict }: Props) {
  const f = useI18n();
  const session = useSession();
  const plan: Plan = session?.user.plan ?? 'free';
  const percent = PLAN_DISCOUNT[plan];

  const [step, setStep] = useState<1 | 2>(1);
  const [customer, setCustomer] = useState<Customer>({ firstName: '', lastName: '', phone: '' });
  const [touched, setTouched] = useState(false);
  const [method, setMethod] = useState<PaymentMethod>('card');
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Har safar ochilganda boshidan boshlanadi; ism va telefon oldingi bronlardan eslab qolinadi.
  // (useLayoutEffect — birinchi chizishdayoq to‘ldirilgan holda chiqadi, bo‘sh “miltillash” yo‘q.)
  useLayoutEffect(() => {
    if (!open) return;
    const d = loadDraft();
    setStep(1);
    setTouched(false);
    setProcessing(false);
    setError(null);
    setCustomer({
      firstName: d.firstName ?? '',
      lastName: d.lastName ?? '',
      phone: d.phone ?? '',
    });
  }, [open]);

  if (!request) return null;
  const range = toRange(request.start, request.durationHours);
  const subtotal = studio.pricePerHour * request.durationHours;
  const discount = Math.round((subtotal * percent) / 100);
  const total = subtotal - discount;

  const errors = {
    firstName: !customer.firstName.trim() ? f.t('checkout.err.required') : !isNameValid(customer.firstName) ? f.t('checkout.err.name') : null,
    lastName: !customer.lastName.trim() ? f.t('checkout.err.required') : !isNameValid(customer.lastName) ? f.t('checkout.err.name') : null,
    phone: phoneDigits(customer.phone).length !== 9 ? f.t('checkout.err.phone') : null,
  };
  const step1Valid = !errors.firstName && !errors.lastName && !errors.phone;

  function next(e: FormEvent) {
    e.preventDefault();
    setTouched(true);
    if (!step1Valid) {
      const firstBad = (['firstName', 'lastName', 'phone'] as const).find((k) => errors[k]);
      document.getElementById(`co-${firstBad}`)?.focus();
      return;
    }
    try {
      window.localStorage.setItem(DRAFT_KEY, JSON.stringify(customer));
    } catch {
      /* majburiy emas */
    }
    setStep(2);
  }

  async function pay(masked: string) {
    if (!request) return;
    setProcessing(true);
    setError(null);
    // Bank bilan “aloqa” — faqat ko‘rinish uchun.
    await new Promise((r) => setTimeout(r, 1600));
    const now = new Date();
    const ymd = `${String(now.getFullYear()).slice(2)}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
    const payment: Payment = {
      method,
      masked,
      txnId: `TX${Date.now().toString(36).toUpperCase()}${rand(4)}`,
      receiptNo: `KDR-${ymd}-${rand(6)}`,
      subtotal,
      discountPercent: percent,
      discount,
      plan,
      total,
      paidAt: now.toISOString(),
    };
    try {
      const res = await bookingRepository.create(request, { customer: { ...customer, phone: `+998${phoneDigits(customer.phone)}` }, payment });
      if (res.status === 'accepted' && res.booking) {
        playSfx('success');
        onClose();
        navigate(href(`/bron/${res.booking.id}`, { yangi: 1 }));
        return;
      }
      setProcessing(false);
      if (res.status === 'conflict') {
        onClose();
        onConflict(res);
      } else setError(f.t('booking.err.save'));
    } catch {
      setProcessing(false);
      setError(f.t('booking.err.save'));
    }
  }

  return (
    <Modal open={open} onClose={onClose} title={f.t('checkout.title')} size="md" locked={processing}>
      <ol className="steps" aria-label={f.t('checkout.title')}>
        {(['checkout.step1', 'checkout.step2', 'checkout.step3'] as const).map((k, i) => (
          <li key={k} className={`steps__item ${i + 1 === step ? 'is-current' : ''} ${i + 1 < step ? 'is-done' : ''}`} aria-current={i + 1 === step ? 'step' : undefined}>
            <span className="steps__dot">{i + 1 < step ? <Icon name="check" size={14} /> : i + 1}</span>
            <span className="steps__label">{f.t(k)}</span>
          </li>
        ))}
      </ol>

      <div className="order glass-inset">
        <div className="order__row order__row--title">
          <strong>{studio.name}</strong>
          <span>
            {f.dateFriendly(request.date)} · {f.range(range.start, range.end)}
          </span>
        </div>
        <div className="order__row">
          <span>{f.t('checkout.subtotal')} ({f.duration(request.durationHours)} × {f.price(studio.pricePerHour)})</span>
          <span>{f.price(subtotal)}</span>
        </div>
        {discount > 0 && (
          <div className="order__row order__row--discount">
            <span>{f.t('checkout.discount', { plan: plan === 'pro' ? 'Pro' : 'Standard', p: percent })}</span>
            <span>−{f.price(discount)}</span>
          </div>
        )}
        <div className="order__row order__row--total">
          <span>{f.t('checkout.total')}</span>
          <strong>{f.price(total)}</strong>
        </div>
      </div>

      {step === 1 ? (
        <form className="co-form step-in" onSubmit={next} noValidate>
          <div className="form-row">
            <Field id="co-firstName" label={f.t('checkout.firstName')} error={touched ? errors.firstName : null}>
              <input
                id="co-firstName"
                autoComplete="given-name"
                value={customer.firstName}
                maxLength={40}
                onChange={(e) => setCustomer({ ...customer, firstName: e.target.value })}
              />
            </Field>
            <Field id="co-lastName" label={f.t('checkout.lastName')} error={touched ? errors.lastName : null}>
              <input
                id="co-lastName"
                autoComplete="family-name"
                value={customer.lastName}
                maxLength={40}
                onChange={(e) => setCustomer({ ...customer, lastName: e.target.value })}
              />
            </Field>
          </div>
          <Field id="co-phone" label={f.t('checkout.phone')} error={touched ? errors.phone : null}>
            <input
              id="co-phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="+998 (90) 123-45-67"
              value={customer.phone}
              onChange={(e) => setCustomer({ ...customer, phone: formatPhone(e.target.value) })}
            />
          </Field>
          <button type="submit" className="btn btn--primary btn--block btn--lg">
            {f.t('common.next')} <Icon name="next" size={18} />
          </button>
        </form>
      ) : (
        <div className="step-in">
          <fieldset className="pay-methods">
            <legend className="field__label">{f.t('checkout.method')}</legend>
            {(
              [
                ['click', 'checkout.click', 'checkout.clickDesc'],
                ['card', 'checkout.card', 'checkout.cardDesc'],
                ['gpay', 'checkout.gpay', 'checkout.gpayDesc'],
              ] as const
            ).map(([id, label, desc]) => (
              <label key={id} className={`pay-method pay-method--${id}`}>
                <input type="radio" name="pay-method" checked={method === id} disabled={processing} onChange={() => { setMethod(id); setError(null); }} />
                <span className={`pay-method__logo pay-logo--${id}`} aria-hidden="true">
                  {id === 'click' ? 'click' : id === 'card' ? <Icon name="card" size={22} /> : <GPayMark />}
                </span>
                <span className="pay-method__text">
                  <strong>{f.t(label)}</strong>
                  <small>{f.t(desc)}</small>
                </span>
                <span className="pay-method__check" aria-hidden="true">
                  <Icon name="check" size={14} />
                </span>
              </label>
            ))}
          </fieldset>

          {method === 'click' && <ClickPay key="click" defaultPhone={customer.phone} total={total} processing={processing} onPay={pay} />}
          {method === 'card' && <CardPay key="card" total={total} processing={processing} onPay={pay} />}
          {method === 'gpay' && <GooglePay key="gpay" total={total} processing={processing} onPay={pay} />}

          {error && <p className="inline-warning" role="alert">{error}</p>}
          <p className="demo-note">
            <Icon name="shield" size={16} /> {f.t('checkout.demoNote')}
          </p>
          <button type="button" className="btn btn--ghost btn--block" onClick={() => setStep(1)} disabled={processing}>
            <Icon name="back" size={18} /> {f.t('common.back')}
          </button>
        </div>
      )}
    </Modal>
  );
}

function Field({ id, label, error, children }: { id: string; label: string; error: string | null; children: React.ReactNode }) {
  return (
    <div className={`input-field ${error ? 'has-error' : ''}`}>
      <label htmlFor={id}>{label}</label>
      {children}
      {error && (
        <p className="input-field__error" id={`${id}-err`} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

function PayButton({ total, processing, disabled, onClick, type = 'submit' }: { total: number; processing: boolean; disabled?: boolean; onClick?: () => void; type?: 'submit' | 'button' }) {
  const f = useI18n();
  return (
    <button type={type} className="btn btn--primary btn--block btn--lg pay-btn" disabled={processing || disabled} onClick={onClick} aria-busy={processing}>
      {processing ? (
        <>
          <span className="spinner" aria-hidden="true" /> {f.t('checkout.processing')}
        </>
      ) : (
        <>
          <Icon name="lock" size={18} /> {f.t('checkout.pay', { sum: f.price(total) })}
        </>
      )}
    </button>
  );
}

// ---------- Click ----------
function ClickPay({ defaultPhone, total, processing, onPay }: { defaultPhone: string; total: number; processing: boolean; onPay: (masked: string) => void }) {
  const f = useI18n();
  const [phone, setPhone] = useState(defaultPhone);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [left, setLeft] = useState(0);
  const [touched, setTouched] = useState(false);
  const codeRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (left <= 0) return;
    const t = window.setTimeout(() => setLeft((x) => x - 1), 1000);
    return () => window.clearTimeout(t);
  }, [left]);

  const phoneOk = phoneDigits(phone).length === 9;
  const send = () => {
    setTouched(true);
    if (!phoneOk) return;
    setSentTo(phone);
    setCode('');
    setLeft(59);
    requestAnimationFrame(() => codeRef.current?.focus());
  };

  return (
    <form
      className="pay-panel glass-inset pop-in"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        setTouched(true);
        if (sentTo && code.length === 6) onPay(maskPhone(sentTo));
      }}
    >
      <Field id="click-phone" label={f.t('checkout.clickPhone')} error={touched && !phoneOk ? f.t('checkout.err.phone') : null}>
        <div className="input-with-btn">
          <input
            id="click-phone"
            type="tel"
            inputMode="tel"
            placeholder="+998 (90) 123-45-67"
            value={phone}
            disabled={processing}
            onChange={(e) => {
              setPhone(formatPhone(e.target.value));
              setSentTo(null);
            }}
          />
          <button type="button" className="btn btn--secondary" onClick={send} disabled={processing || left > 0}>
            {sentTo ? (left > 0 ? f.t('checkout.resendIn', { s: left }) : f.t('checkout.resend')) : f.t('checkout.sendCode')}
          </button>
        </div>
      </Field>
      {sentTo && (
        <div className="pop-in">
          <p className="inline-note">
            {f.t('checkout.codeSent', { phone: sentTo })} <strong>{f.t('checkout.codeDemo')}</strong>
          </p>
          <Field id="click-code" label={f.t('checkout.code')} error={touched && code.length !== 6 ? f.t('checkout.err.code') : null}>
            <input
              id="click-code"
              ref={codeRef}
              className="code-input"
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="••••••"
              value={code}
              disabled={processing}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            />
          </Field>
        </div>
      )}
      <PayButton total={total} processing={processing} disabled={!sentTo} />
    </form>
  );
}

// ---------- Bank kartasi ----------
function CardPay({ total, processing, onPay }: { total: number; processing: boolean; onPay: (masked: string) => void }) {
  const f = useI18n();
  const [number, setNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [touched, setTouched] = useState(false);
  const digits = number.replace(/\D/g, '');
  const brand = cardBrand(digits);
  const exp = validExpiry(expiry, new Date());
  const numErr = digits.length !== 16 ? f.t('checkout.err.card') : null;
  const expErr = exp === 'format' ? f.t('checkout.err.expiry') : exp === 'expired' ? f.t('checkout.err.expired') : null;
  const uid = useId();

  return (
    <form
      className="pay-panel glass-inset pop-in"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        setTouched(true);
        if (!numErr && !expErr) onPay(maskCard(digits, brand));
        else document.getElementById(numErr ? `${uid}-num` : `${uid}-exp`)?.focus();
      }}
    >
      <div className={`card-visual card-visual--${brand.id}`} aria-hidden="true">
        <span className="card-visual__chip" />
        <span className="card-visual__brand">{brand.label}</span>
        <span className="card-visual__number">{formatCard(digits.padEnd(16, '•'))}</span>
        <span className="card-visual__exp">{expiry || f.t('checkout.expiryPh')}</span>
      </div>
      <Field id={`${uid}-num`} label={f.t('checkout.cardNumber')} error={touched ? numErr : null}>
        <input
          id={`${uid}-num`}
          inputMode="numeric"
          autoComplete="cc-number"
          placeholder="8600 1234 5678 9012"
          value={number}
          disabled={processing}
          onChange={(e) => setNumber(formatCard(e.target.value.replace(/\D/g, '').slice(0, 16)))}
        />
      </Field>
      <Field id={`${uid}-exp`} label={f.t('checkout.expiry')} error={touched ? expErr : null}>
        <input
          id={`${uid}-exp`}
          className="input--short"
          inputMode="numeric"
          autoComplete="cc-exp"
          placeholder={f.t('checkout.expiryPh')}
          value={expiry}
          disabled={processing}
          onChange={(e) => setExpiry(formatExpiry(e.target.value, expiry))}
        />
      </Field>
      <PayButton total={total} processing={processing} />
    </form>
  );
}

// ---------- Google Pay ----------
function GPayMark() {
  return (
    <svg viewBox="0 0 40 16" width="40" height="16" aria-hidden="true">
      <text x="0" y="13" fontFamily="Arial, sans-serif" fontWeight="700" fontSize="14">
        <tspan fill="#4285F4">G</tspan>
        <tspan fill="currentColor"> Pay</tspan>
      </text>
    </svg>
  );
}

function GooglePay({ total, processing, onPay }: { total: number; processing: boolean; onPay: (masked: string) => void }) {
  const f = useI18n();
  const [sheet, setSheet] = useState(false);
  const card = 'Visa •••• 4242';
  return (
    <div className="pay-panel glass-inset pop-in">
      <p className="muted">{f.t('checkout.gpayText')}</p>
      {!sheet ? (
        <button type="button" className="gpay-btn" onClick={() => setSheet(true)} disabled={processing}>
          <span>{f.t('checkout.gpayButton')}</span>
        </button>
      ) : (
        <div className="gpay-sheet pop-in" role="group" aria-label={f.t('checkout.gpaySheet')}>
          <div className="gpay-sheet__head">
            <GPayMark />
            <button type="button" className="icon-btn" onClick={() => setSheet(false)} disabled={processing} aria-label={f.t('common.close')}>
              <Icon name="x" size={18} />
            </button>
          </div>
          <dl className="gpay-sheet__rows">
            <div>
              <dt>{f.t('checkout.gpayTo')}</dt>
              <dd>Kadr Studio</dd>
            </div>
            <div>
              <dt>{f.t('checkout.gpayCard')}</dt>
              <dd>
                <span className="mini-visa">VISA</span> {card}
              </dd>
            </div>
            <div className="gpay-sheet__total">
              <dt>{f.t('checkout.total')}</dt>
              <dd>{f.price(total)}</dd>
            </div>
          </dl>
          <PayButton type="button" total={total} processing={processing} onClick={() => onPay(card)} />
        </div>
      )}
    </div>
  );
}

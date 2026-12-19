// Shisha (liquid glass) uslubidagi modal oyna: <dialog> asosida —
// fokus ichkarida qoladi, Esc bilan yopiladi, ochilganda “bounce” bilan chiqadi.
import { useEffect, useRef, type ReactNode } from 'react';
import { useI18n } from '../../i18n';
import { Icon } from './Icon';

interface Props {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  children: ReactNode;
  size?: 'sm' | 'md' | 'lg';
  /** Yopish taqiqlangan holat (masalan, to‘lov jarayonida). */
  locked?: boolean;
  labelledBy?: string;
}

export function Modal({ open, onClose, title, children, size = 'md', locked = false }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const { t } = useI18n();
  const lockedRef = useRef(locked);
  lockedRef.current = locked;

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal();
      document.documentElement.classList.add('has-modal');
    } else if (!open && d.open) {
      d.close();
    }
    return () => {
      if (!open) return;
      document.documentElement.classList.remove('has-modal');
    };
  }, [open]);

  // Komponent butunlay olib tashlansa ham sahifa skroli qaytadi.
  useEffect(() => () => document.documentElement.classList.remove('has-modal'), []);

  return (
    <dialog
      ref={ref}
      className={`modal modal--${size}`}
      onCancel={(e) => {
        e.preventDefault();
        if (!lockedRef.current) onClose();
      }}
      onClick={(e) => {
        // Fon (backdrop) bosilganda yopiladi.
        if (e.target === e.currentTarget && !lockedRef.current) onClose();
      }}
    >
      {open && (
        <div className="modal__panel glass">
          <div className="modal__head">
            <h2 className="modal__title">{title}</h2>
            <button type="button" className="icon-btn" onClick={onClose} disabled={locked} aria-label={t('common.close')}>
              <Icon name="x" />
            </button>
          </div>
          <div className="modal__body">{children}</div>
        </div>
      )}
    </dialog>
  );
}

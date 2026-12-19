import type { StudioType } from '../data/studios';
import { useI18n } from '../i18n';

export function TypeTag({ type }: { type: StudioType }) {
  const { t } = useI18n();
  return (
    <span className={`type-tag type-tag--${type}`}>
      <span className="type-tag__dot" aria-hidden="true" />
      {t(`type.${type}`)}
    </span>
  );
}

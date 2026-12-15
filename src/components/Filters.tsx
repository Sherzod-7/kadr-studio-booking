import { STUDIO_TYPES, type StudioType } from '../data/studios';
import { useI18n } from '../i18n';

export type TypeFilter = StudioType | 'all';

export function TypeChips({ type, onType }: { type: TypeFilter; onType: (t: TypeFilter) => void }) {
  const { t } = useI18n();
  const options: { value: TypeFilter; label: string }[] = [
    { value: 'all', label: t('catalog.all') },
    ...STUDIO_TYPES.map((v) => ({ value: v, label: t(`type.${v}`) })),
  ];
  return (
    <fieldset className="chips glass" aria-label={t('catalog.typeLabel')}>
      <legend className="sr-only">{t('catalog.typeLabel')}</legend>
      {options.map((o) => (
        <label key={o.value} className="chip">
          <input type="radio" name="studio-type" value={o.value} checked={type === o.value} onChange={() => onType(o.value)} />
          <span>{o.label}</span>
        </label>
      ))}
    </fieldset>
  );
}

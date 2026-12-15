import { useI18n } from '../i18n';

export function NotFoundPage({ text }: { text?: string }) {
  const { t } = useI18n();
  return (
    <div className="container narrow">
      <div className="empty glass bounce-in">
        <h1 tabIndex={-1} data-page-title className="empty__title">
          {text ?? t('notFound.text')}
        </h1>
        <a className="btn btn--secondary" href="#/">
          {t('notFound.back')}
        </a>
      </div>
    </div>
  );
}

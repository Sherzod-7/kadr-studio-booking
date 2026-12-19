// Sozlamalar: til, sayt rejimi (kunduzgi/tungi), fasl, fasl effektlari va tovushlar.
import { useI18n } from '../i18n';
import { LANGS } from '../i18n/strings';
import { SEASONS, setSettings, useSettings, type Season } from '../settings/store';
import { playSfx } from '../sfx/sfx';
import { Icon, type IconName } from './ui/Icon';
import { Modal } from './ui/Modal';

const SEASON_ICON: Record<Season, IconName> = { spring: 'flower', summer: 'sun', autumn: 'leaf', winter: 'snow' };

export function SettingsSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const s = useSettings();
  const { t } = useI18n();
  return (
    <Modal open={open} onClose={onClose} title={t('settings.title')} size="sm">
      <fieldset className="setting">
        <legend className="setting__label">
          <Icon name="globe" size={18} /> {t('settings.lang')}
        </legend>
        <div className="seg seg--3">
          {LANGS.map((l) => (
            <label key={l.id} className="seg__item">
              <input type="radio" name="set-lang" checked={s.lang === l.id} onChange={() => setSettings({ lang: l.id })} />
              <span lang={l.id}>{l.label}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="setting">
        <legend className="setting__label">
          <Icon name={s.theme === 'dark' ? 'moon' : 'sun'} size={18} /> {t('settings.theme')}
        </legend>
        <div className="seg seg--2">
          {(['light', 'dark'] as const).map((th) => (
            <label key={th} className="seg__item">
              <input type="radio" name="set-theme" checked={s.theme === th} onChange={() => setSettings({ theme: th })} />
              <span>
                <Icon name={th === 'dark' ? 'moon' : 'sun'} size={16} /> {t(th === 'dark' ? 'settings.dark' : 'settings.light')}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="setting">
        <legend className="setting__label">
          <Icon name={SEASON_ICON[s.season]} size={18} /> {t('settings.season')}
        </legend>
        <div className="season-grid">
          {SEASONS.map((se) => (
            <label key={se} className={`season-opt season-opt--${se}`}>
              <input type="radio" name="set-season" checked={s.season === se} onChange={() => setSettings({ season: se })} />
              <span className="season-opt__swatch" aria-hidden="true">
                <Icon name={SEASON_ICON[se]} size={22} />
              </span>
              <span className="season-opt__name">{t(`season.${se}`)}</span>
            </label>
          ))}
        </div>
        <p className="setting__hint">{t('settings.seasonHint')}</p>
        <label className="switch">
          <input type="checkbox" checked={s.effects} onChange={(e) => setSettings({ effects: e.target.checked })} />
          <span className="switch__track" aria-hidden="true" />
          <span>{t('settings.effects')}</span>
        </label>
      </fieldset>

      <fieldset className="setting">
        <legend className="setting__label">
          <Icon name={s.sound ? 'volume' : 'mute'} size={18} /> {t('settings.soundTitle')}
        </legend>
        <label className="switch" data-sfx="none">
          <input
            type="checkbox"
            checked={s.sound}
            onChange={(e) => {
              setSettings({ sound: e.target.checked });
              // Yoqilganda qanday eshitilishini darhol bildiramiz.
              if (e.target.checked) playSfx('pop');
            }}
          />
          <span className="switch__track" aria-hidden="true" />
          <span>{t('settings.sound')}</span>
        </label>
      </fieldset>
    </Modal>
  );
}

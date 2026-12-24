import type { RoomSettings, SavedQuestion } from '../data';
import { TimeSelect } from './TimeSelect';
import { ViewSwitch } from './ViewSwitch';
import { t } from '../i18n';

const ONCE = [
  { value: 'free', get label() { return t('계속 바꿀 수 있음'); } },
  { value: 'once', get label() { return t('한 번만'); } },
] as const;
const NEXT = [
  { value: 'manual', get label() { return t('직접 넘기기'); } },
  { value: 'auto', get label() { return t('자동으로'); } },
] as const;

/** 시작 버튼 바로 위에서 바꾸는 진행 방식 */
export function QuickSettings({
  settings,
  left,
  onChange,
  onTime,
}: {
  settings: RoomSettings;
  /** 아직 내지 않은 문제 */
  left: SavedQuestion[];
  onChange: (settings: RoomSettings) => void;
  onTime: (ids: string[], seconds: number | null) => void;
}) {
  const times = new Set(left.map(({ seconds }) => seconds));
  return (
    <div className="grid gap-1.5 text-base font-semibold text-ink-soft">
      {left.length > 0 && (
        <label className="flex items-center justify-between gap-3">{t('풀이 시간')}<TimeSelect
            value={times.size === 1 ? [...times][0]! : undefined}
            onChange={(seconds) => onTime(left.map(({ id }) => id), seconds)}
            className="text-ink"
          />
        </label>
      )}
      <p>{t('답 내는 방식')}</p>
      <ViewSwitch
        compact
        label={t('답 내는 방식')}
        options={ONCE}
        value={settings.once ? 'once' : 'free'}
        onChange={(value) => onChange({ ...settings, once: value === 'once' })}
      />
      <p>{t('다음 문제로')}</p>
      <ViewSwitch
        compact
        label={t('다음 문제로')}
        options={NEXT}
        value={settings.auto ? 'auto' : 'manual'}
        onChange={(value) => onChange({ ...settings, auto: value === 'auto' })}
      />
    </div>
  );
}

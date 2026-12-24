import type { RoomSettings, SavedQuestion } from '../data';
import { TimeSelect } from './TimeSelect';
import { ViewSwitch } from './ViewSwitch';

const ONCE = [
  { value: 'free', label: '계속 바꿀 수 있음' },
  { value: 'once', label: '한 번만' },
] as const;
const NEXT = [
  { value: 'manual', label: '직접 넘기기' },
  { value: 'auto', label: '자동으로' },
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
        <label className="flex items-center justify-between gap-3">
          풀이 시간
          <TimeSelect
            value={times.size === 1 ? [...times][0]! : undefined}
            onChange={(seconds) => onTime(left.map(({ id }) => id), seconds)}
            className="text-ink"
          />
        </label>
      )}
      <p>답 내는 방식</p>
      <ViewSwitch
        compact
        label="답 내는 방식"
        options={ONCE}
        value={settings.once ? 'once' : 'free'}
        onChange={(value) => onChange({ ...settings, once: value === 'once' })}
      />
      <p>다음 문제로</p>
      <ViewSwitch
        compact
        label="다음 문제로"
        options={NEXT}
        value={settings.auto ? 'auto' : 'manual'}
        onChange={(value) => onChange({ ...settings, auto: value === 'auto' })}
      />
    </div>
  );
}

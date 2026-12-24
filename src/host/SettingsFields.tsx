import type { RoomSettings } from '../data';
import { RESULT_SECONDS } from './useAutopilot';
import { t } from '../i18n';

function Choice({
  name,
  legend,
  value,
  options,
  onChange,
}: {
  name: string;
  legend: string;
  value: boolean;
  options: { value: boolean; label: string; note: string }[];
  onChange: (value: boolean) => void;
}) {
  return (
    <fieldset className="min-w-0">
      <legend className="text-lg font-semibold">{legend}</legend>
      <div className="mt-2 grid gap-2">
        {options.map((option) => (
          <label
            key={String(option.value)}
            className="flex min-h-14 cursor-pointer items-center gap-3 rounded-xl border-2 border-line bg-surface px-4 py-2 has-checked:border-accent has-checked:bg-accent-wash"
          >
            <input
              type="radio"
              name={name}
              className="size-5 shrink-0 accent-accent"
              checked={value === option.value}
              onChange={() => onChange(option.value)}
            />
            <span className="min-w-0">
              <span className="block text-lg leading-snug font-bold">{option.label}</span>
              <span className="block text-base leading-snug text-ink-soft">{option.note}</span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** 방마다 정하는 진행 방식 두 가지 */
export function SettingsFields({
  settings,
  onChange,
}: {
  settings: RoomSettings;
  onChange: (settings: RoomSettings) => void;
}) {
  return (
    <div className="grid gap-5">
      <Choice
        name="once"
        legend={t('답 내는 방식')}
        value={settings.once}
        onChange={(once) => onChange({ ...settings, once })}
        options={[
          { value: false, label: t('시간 안에 계속 바꿀 수 있음'), note: t('마지막에 낸 답을 셉니다.') },
          { value: true, label: t('한 번만 낼 수 있음'), note: t('내고 나면 바꿀 수 없습니다.') },
        ]}
      />
      <Choice
        name="auto"
        legend={t('다음 문제로 넘어가기')}
        value={settings.auto}
        onChange={(auto) => onChange({ ...settings, auto })}
        options={[
          { value: false, label: t('직접 넘기기'), note: t('결과를 보고 버튼을 누릅니다.') },
          {
            value: true,
            label: t('자동으로 넘기기'),
            note: t('마감하고 {1}초 뒤 넘어갑니다.', RESULT_SECONDS),
          },
        ]}
      />
    </div>
  );
}

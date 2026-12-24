import { secondsText } from '../ui/time';
import { t } from '../i18n';

const CHOICES = [null, 10, 20, 30, 45, 60, 90, 120, 180, 300];
const MIXED = 'mixed';

/** 풀이 시간을 고른다. value가 undefined이면 문제마다 다르다는 뜻이다. */
export function TimeSelect({
  id,
  label,
  value,
  onChange,
  className = '',
}: {
  id?: string;
  /** 화면에 이름표가 따로 없을 때 읽어 줄 이름 */
  label?: string;
  value: number | null | undefined;
  onChange: (seconds: number | null) => void;
  className?: string;
}) {
  const choices = value === undefined || CHOICES.includes(value) ? CHOICES : [...CHOICES, value];
  return (
    <select
      id={id}
      aria-label={label}
      value={value === undefined ? MIXED : String(value)}
      onChange={(event) => onChange(event.target.value === 'null' ? null : Number(event.target.value))}
      className={`min-h-12 rounded-xl border-2 border-line bg-surface px-3 text-lg font-semibold ${className}`}
    >
      {value === undefined && (
        <option value={MIXED} disabled>{t('문항별로')}</option>
      )}
      {choices.map((seconds) => (
        <option key={String(seconds)} value={String(seconds)}>
          {secondsText(seconds)}
        </option>
      ))}
    </select>
  );
}

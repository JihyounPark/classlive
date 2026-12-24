import type { Timer } from '../data';
import { useTimeLeft } from '../data/hooks';
import { clockText } from './time';
import { t } from '../i18n';

/** 남은 시간. 5초가 남으면 색으로도 알린다. */
export function TimeText({ timer, className = '' }: { timer: Timer; className?: string }) {
  const left = useTimeLeft(timer) ?? 0;
  return (
    <span
      role="timer"
      aria-label={t('남은 시간')}
      className={`font-bold tabular-nums ${left <= 5000 ? 'text-danger' : 'text-accent-deep'} ${className}`}
    >
      {clockText(left)}
    </span>
  );
}

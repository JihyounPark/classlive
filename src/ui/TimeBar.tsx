import type { Timer } from '../data';
import { useTimeLeft } from '../data/hooks';

/** 남은 시간만큼 채운 막대 */
export function TimeBar({ timer, className = '' }: { timer: Timer; className?: string }) {
  const left = useTimeLeft(timer) ?? 0;
  return (
    <div aria-hidden className={`h-2 overflow-hidden rounded-full bg-track ${className}`}>
      <div
        className="h-full rounded-full bg-bar transition-[width] duration-200 ease-linear"
        style={{ width: `${Math.min(100, (left / timer.total) * 100)}%` }}
      />
    </div>
  );
}

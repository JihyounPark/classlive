import { motion } from 'motion/react';
import { CorrectBadge } from '../ui/CorrectBadge';
import type { TallyRow } from './tally';

/** 보기 목록. 결과를 켜면 그 자리에서 막대가 자란다. */
export function ChoiceResult({
  rows,
  showResult,
  correct,
}: {
  rows: TallyRow[];
  showResult: boolean;
  /** 공개한 정답의 보기 번호 */
  correct: number | null;
}) {
  return (
    <ol className="flex flex-1 flex-col justify-center gap-[clamp(1rem,3.2vh,2.25rem)]">
      {rows.map((row, index) => (
        <li key={index} className="flex flex-wrap items-center gap-x-4 gap-y-1 sm:flex-nowrap sm:gap-x-6">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-track text-2xl sm:size-14 sm:text-3xl font-bold tabular-nums">
            {index + 1}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-2xl sm:text-[clamp(1.75rem,2.5vw,2.75rem)] leading-tight font-semibold">
              {row.label}
              {index === correct && <CorrectBadge />}
            </p>
            {showResult && (
              <div className="mt-2 h-6 bg-track">
                <motion.div
                  className="h-full rounded-r-[4px] bg-bar"
                  initial={{ width: 0 }}
                  animate={{ width: `${row.percent}%` }}
                  transition={{ duration: 0.45, ease: 'easeOut' }}
                />
              </div>
            )}
          </div>
          {showResult && (
            <p className="flex w-full shrink-0 items-baseline justify-end whitespace-nowrap sm:w-60 tabular-nums">
              <span className="text-3xl font-bold sm:text-5xl">{row.count}명</span>
              <span className="w-20 text-right text-[1.625rem] text-ink-soft">{row.percent}%</span>
            </p>
          )}
        </li>
      ))}
    </ol>
  );
}

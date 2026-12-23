import { motion } from 'motion/react';
import { CorrectBadge } from '../ui/CorrectBadge';
import type { TallyRow } from './tally';

/** 통계가 없을 때는 보기를 읽기 쉽게 크게 채워 보인다. */
const PLAIN = 'rounded-2xl border border-line bg-surface px-3 py-2 sm:px-5';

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
    <ol
      className={`flex flex-1 flex-col justify-center ${
        showResult ? 'gap-[clamp(0.5rem,2vh,1rem)] sm:gap-[clamp(1rem,3.2vh,2.25rem)]' : 'gap-[clamp(0.5rem,1.6vh,1.25rem)]'
      }`}
    >
      {rows.map((row, index) => (
        <li
          key={index}
          className={`flex items-center gap-x-3 sm:gap-x-6 ${showResult ? '' : PLAIN}`}
        >
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-track text-2xl sm:size-14 sm:text-3xl font-bold tabular-nums">
            {index + 1}
          </span>
          <div className="min-w-0 flex-1">
            <p
              className={`text-xl leading-tight font-semibold ${
                showResult ? 'sm:text-[clamp(1.75rem,2.5vw,2.75rem)]' : 'sm:text-[clamp(2rem,2.9vw,3.25rem)]'
              }`}
            >
              {row.label}
              {index === correct && <CorrectBadge />}
            </p>
            {showResult && (
              <div className="mt-1 h-4 bg-track sm:mt-2 sm:h-6">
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
            <p className="flex w-16 shrink-0 flex-col items-end whitespace-nowrap tabular-nums sm:w-60 sm:flex-row sm:items-baseline sm:justify-end">
              <span className="text-2xl leading-tight font-bold sm:text-5xl">{row.count}명</span>
              <span className="text-right text-lg leading-tight text-ink-soft sm:w-20 sm:text-[1.625rem]">{row.percent}%</span>
            </p>
          )}
        </li>
      ))}
    </ol>
  );
}

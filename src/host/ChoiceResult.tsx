import { motion } from 'motion/react';
import { CorrectBadge } from '../ui/CorrectBadge';
import type { TallyRow } from './tally';
import { t } from '../i18n';

/** 통계가 없을 때는 보기를 읽기 쉽게 크게 채워 보인다. */
const PLAIN = 'rounded-2xl border border-line bg-surface px-3 py-2 @2xl:px-5';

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
        showResult ? 'gap-[clamp(0.5rem,2vh,1rem)] @2xl:gap-[clamp(1rem,3.2vh,2.25rem)]' : 'gap-[clamp(0.5rem,1.6vh,1.25rem)]'
      }`}
    >
      {rows.map((row, index) => (
        <li
          key={index}
          className={`flex items-center gap-x-3 @2xl:gap-x-6 ${showResult ? '' : PLAIN}`}
        >
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-track text-2xl @2xl:size-14 @2xl:text-3xl font-bold tabular-nums">
            {index + 1}
          </span>
          <div className="min-w-0 flex-1">
            <p
              className={`text-xl leading-tight font-semibold ${
                showResult ? '@2xl:text-[clamp(1.75rem,2.5cqw,2.75rem)]' : '@2xl:text-[clamp(2rem,2.9cqw,3.25rem)]'
              }`}
            >
              {row.label}
              {index === correct && <CorrectBadge />}
            </p>
            {showResult && (
              <div className="mt-1 h-4 bg-track @2xl:mt-2 @2xl:h-6">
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
            <p className="flex w-16 shrink-0 flex-col items-end whitespace-nowrap tabular-nums @2xl:w-60 @2xl:flex-row @2xl:items-baseline @2xl:justify-end">
              <span className="text-2xl leading-tight font-bold @2xl:text-5xl">{t('{1}명', row.count)}</span>
              <span className="text-right text-lg leading-tight text-ink-soft @2xl:w-20 @2xl:text-[1.625rem]">{row.percent}%</span>
            </p>
          )}
        </li>
      ))}
    </ol>
  );
}

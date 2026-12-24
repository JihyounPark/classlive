import { motion } from 'motion/react';
import type { AnswerValue } from '../data';
import { tallyScale } from './tally';
import { t } from '../i18n';

/** 1~5점 분포를 세로 막대로 보이고 평균을 함께 적는다. */
export function ScaleResult({
  ends,
  values,
  showResult,
}: {
  ends: string[];
  values: AnswerValue[];
  showResult: boolean;
}) {
  const { rows, average } = tallyScale(values);
  const most = Math.max(1, ...rows.map((row) => row.count));
  return (
    <div className="flex flex-1 flex-col justify-center gap-4">
      {showResult && (
        <p className="text-center text-2xl font-semibold">{t('평균')}{' '}
          <strong data-testid="average" className="text-5xl tabular-nums">
            {average === null ? '-' : average.toFixed(1)}
          </strong>{t('점')}</p>
      )}
      <ol className="mx-auto grid w-full max-w-5xl grid-cols-5 gap-2 @2xl:gap-6">
        {rows.map((row, index) => (
          <li key={index} className="flex min-w-0 flex-col items-center gap-2">
            {showResult && (
              <>
                <p className="text-2xl font-bold tabular-nums @2xl:text-3xl">{t('{1}명', row.count)}</p>
                <div className="flex h-[min(22vh,16rem)] w-full items-end border-b-2 border-line">
                  <motion.div
                    className="w-full rounded-t-[4px] bg-bar"
                    initial={{ height: 0 }}
                    animate={{ height: `${(row.count / most) * 100}%` }}
                    transition={{ duration: 0.45, ease: 'easeOut' }}
                  />
                </div>
              </>
            )}
            <span className="grid size-10 place-items-center rounded-xl bg-track text-2xl font-bold @2xl:size-14 @2xl:text-3xl">
              {index + 1}
            </span>
          </li>
        ))}
      </ol>
      <p className="mx-auto flex w-full max-w-5xl justify-between gap-6 text-2xl font-semibold">
        <span>{ends[0]}</span>
        <span className="text-right">{ends[1]}</span>
      </p>
    </div>
  );
}

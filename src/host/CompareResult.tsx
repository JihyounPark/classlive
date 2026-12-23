import { motion } from 'motion/react';
import type { ReactNode } from 'react';
import type { AnswerValue } from '../data';
import { CorrectBadge } from '../ui/CorrectBadge';
import { tallyChoices, tallyScale, type TallyRow } from './tally';

const GROW = { duration: 0.45, ease: 'easeOut' } as const;

function Bar({ name, row, first = false }: { name: string; row: TallyRow; first?: boolean }) {
  return (
    <div className="flex items-center gap-x-2 sm:gap-x-4">
      <span className={`w-10 shrink-0 text-lg font-semibold sm:w-14 sm:text-2xl ${first ? 'text-ink-soft' : ''}`}>
        {name}
      </span>
      <div className="h-3 min-w-0 flex-1 bg-track sm:h-5">
        <motion.div
          className={`h-full rounded-r-[4px] ${first ? 'bg-bar-first' : 'bg-bar'}`}
          initial={{ width: 0 }}
          animate={{ width: `${row.percent}%` }}
          transition={GROW}
        />
      </div>
      <p className="flex w-24 shrink-0 items-baseline justify-end gap-x-2 leading-tight whitespace-nowrap tabular-nums sm:w-44">
        <strong className="text-xl sm:text-3xl">{row.count}명</strong>
        <span className="w-10 text-right text-base text-ink-soft sm:w-16 sm:text-2xl">{row.percent}%</span>
      </p>
    </div>
  );
}

/** 처음 투표와 다시 투표를 보기마다 위아래로 나란히 놓는다. */
export function ChoiceCompare({
  options,
  first,
  second,
  correct,
}: {
  options: string[];
  first: AnswerValue[];
  second: AnswerValue[];
  correct: number | null;
}) {
  const [before, after] = [tallyChoices(options, first), tallyChoices(options, second)];
  return (
    <ol className="flex flex-1 flex-col justify-center gap-[clamp(0.5rem,1.8vh,1.5rem)]">
      {options.map((option, index) => (
        <li key={index} className="flex items-center gap-x-3 sm:gap-x-6">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-track text-2xl font-bold tabular-nums sm:size-12">
            {index + 1}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-xl leading-tight font-semibold sm:text-[1.75rem]">
              {option}
              {index === correct && <CorrectBadge />}
            </p>
            <Bar name="처음" row={before[index]!} first />
            <Bar name="다시" row={after[index]!} />
          </div>
        </li>
      ))}
    </ol>
  );
}

/** 점수마다 처음과 다시를 나란히 세우고 두 평균을 함께 적는다. */
export function ScaleCompare({
  ends,
  first,
  second,
}: {
  ends: string[];
  first: AnswerValue[];
  second: AnswerValue[];
}) {
  const [before, after] = [tallyScale(first), tallyScale(second)];
  const most = Math.max(1, ...[...before.rows, ...after.rows].map((row) => row.count));
  const average = (name: string, value: number | null, mark: string) => (
    <span className="flex items-baseline gap-2">
      <span aria-hidden className={`inline-block size-[0.8em] rounded-sm ${mark}`} />
      {name} 평균
      <strong className="text-4xl tabular-nums sm:text-5xl">{value === null ? '-' : value.toFixed(1)}</strong>점
    </span>
  );
  return (
    <div className="flex flex-1 flex-col justify-center gap-4">
      <p className="flex flex-wrap justify-center gap-x-10 gap-y-1 text-xl font-semibold sm:text-2xl">
        {average('처음', before.average, 'bg-bar-first')}
        {average('다시', after.average, 'bg-bar')}
      </p>
      <ol className="mx-auto grid w-full max-w-5xl grid-cols-5 gap-2 sm:gap-6">
        {after.rows.map((row, index) => (
          <li key={index} className="flex min-w-0 flex-col items-center gap-2">
            <div className="grid h-[min(30vh,20rem)] w-full grid-cols-2 items-end gap-1 border-b-2 border-line">
              {[before.rows[index]!, row].map((bar, round) => (
                <div key={round} className="flex h-full min-w-0 flex-col justify-end">
                  <p className="text-center text-base font-bold whitespace-nowrap tabular-nums sm:text-2xl">
                    <span className="sr-only">{round === 0 ? '처음' : '다시'} </span>
                    {bar.count}
                    <span className="max-sm:sr-only">명</span>
                  </p>
                  <motion.div
                    className={`shrink-0 rounded-t-[4px] ${round === 0 ? 'bg-bar-first' : 'bg-bar'}`}
                    initial={{ height: 0 }}
                    animate={{ height: `${(bar.count / most) * 82}%` }}
                    transition={GROW}
                  />
                </div>
              ))}
            </div>
            <span className="grid size-10 place-items-center rounded-xl bg-track text-2xl font-bold sm:size-14 sm:text-3xl">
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

/** 주관식은 두 워드클라우드를 나란히 놓는다. */
export function ShortCompare({ first, second }: { first: ReactNode; second: ReactNode }) {
  return (
    <div className="grid flex-1 gap-6 md:grid-cols-2">
      {[
        { name: '처음', mark: 'bg-bar-first', result: first },
        { name: '다시', mark: 'bg-bar', result: second },
      ].map(({ name, mark, result }) => (
        <section key={name} aria-label={`${name} 낸 답`} className="flex min-w-0 flex-col rounded-2xl border border-line p-3">
          <h2 className="flex items-center gap-3 text-2xl font-bold">
            <span aria-hidden className={`size-5 rounded-sm ${mark}`} />
            {name}
          </h2>
          {result}
        </section>
      ))}
    </div>
  );
}

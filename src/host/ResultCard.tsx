import { answersId, type AnswerValue, type SavedQuestion } from '../data';
import { useAnswers, useHiddenWords } from '../data/hooks';
import { CorrectBadge } from '../ui/CorrectBadge';
import { color, Pie } from './PieResult';
import { tallyChoices, tallyScale } from './tally';
import type { ChoiceView } from './useChoiceView';
import { tallyWords } from './words';

const WORDS = 8;

/** 바둑판의 한 칸. 어디를 눌러도 이 문제를 고른다. */
export function ResultCard({
  code,
  question,
  number,
  shown,
  correct,
  view,
  disabled,
  onPick,
}: {
  code: string;
  question: SavedQuestion;
  number: number;
  /** 강의실 화면에 떠 있다. */
  shown: boolean;
  /** 공개한 정답의 보기 번호 */
  correct: number | null;
  /** 객관식 차트 모양 */
  view: ChoiceView;
  disabled: boolean;
  onPick: () => void;
}) {
  // 다시 투표했으면 마지막 결과를 보이고, 처음 결과와의 비교는 크게 볼 때 보인다.
  const place = answersId(question.id, question.revoted ? 2 : 1);
  const { values, failed } = useAnswers(code, place);

  function result() {
    if (failed) {
      return (
        <p role="alert" className="font-semibold text-danger">
          결과를 불러오지 못했습니다. 화면을 새로고침해 주세요.
        </p>
      );
    }
    if (question.type === 'choice') {
      return <Choices options={question.options} values={values} correct={correct} view={view} />;
    }
    if (question.type === 'scale') return <Scale values={values} />;
    return <Words code={code} questionId={place} values={values} />;
  }

  return (
    <li
      className={`relative flex min-w-0 flex-col gap-3 rounded-2xl border-2 p-3 transition-colors focus-within:border-accent sm:p-5 ${
        shown ? 'border-accent bg-accent-wash' : 'border-line bg-surface hover:border-accent'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-x-3 text-base font-semibold text-ink-soft">
        <span className="tabular-nums">
          응답 {values.length}명{question.revoted && ' · 다시 투표함'}
        </span>
        {shown && <span className="text-accent-deep">강의실에 표시 중</span>}
      </div>
      <h2 className="text-lg leading-snug font-bold sm:text-xl">
        {/* 누르는 자리를 칸 전체로 넓힌다. */}
        <button
          type="button"
          aria-pressed={shown}
          disabled={disabled}
          onClick={onPick}
          className="line-clamp-3 w-full text-left after:absolute after:inset-0 after:rounded-2xl"
        >
          {number}. {question.text}
        </button>
      </h2>
      {result()}
    </li>
  );
}

function Choices({
  options,
  values,
  correct,
  view,
}: {
  options: string[];
  values: AnswerValue[];
  correct: number | null;
  view: ChoiceView;
}) {
  const rows = tallyChoices(options, values);
  if (view === 'pie') {
    return (
      <div className="flex flex-wrap items-center gap-4">
        <Pie rows={rows} className="mx-auto w-28 sm:w-32" />
        <ol className="grid min-w-0 flex-1 basis-32 gap-1.5">
          {rows.map((row, index) => (
            <li key={index} className="flex items-start gap-2 text-base leading-tight font-semibold">
              <span aria-hidden className="mt-0.5 size-4 shrink-0 rounded" style={{ background: color(index) }} />
              <span className="line-clamp-2 min-w-0 flex-1">
                {index + 1}. {row.label}
                {index === correct && <CorrectBadge />}
              </span>
              <span className="shrink-0 text-right whitespace-nowrap tabular-nums">
                <strong>{row.count}명</strong> <span className="text-ink-soft">{row.percent}%</span>
              </span>
            </li>
          ))}
        </ol>
      </div>
    );
  }
  return (
    <ol className="grid gap-2">
      {rows.map((row, index) => (
        <li key={index} className="text-base leading-tight">
          <p className="line-clamp-2 font-semibold">
            {index + 1}. {row.label}
            {index === correct && <CorrectBadge />}
          </p>
          <div className="mt-1 flex items-center gap-2">
            <div className="h-3 min-w-0 flex-1 bg-track">
              <div className="h-full rounded-r-[4px] bg-bar" style={{ width: `${row.percent}%` }} />
            </div>
            <span className="shrink-0 whitespace-nowrap tabular-nums">
              <strong className="inline-block min-w-10 text-right">{row.count}명</strong>{' '}
              <span className="inline-block w-11 text-right text-ink-soft">{row.percent}%</span>
            </span>
          </div>
        </li>
      ))}
    </ol>
  );
}

function Scale({ values }: { values: AnswerValue[] }) {
  const { rows, average } = tallyScale(values);
  const most = Math.max(1, ...rows.map((row) => row.count));
  return (
    <div>
      <p className="text-base font-semibold">
        평균{' '}
        <strong className="text-2xl tabular-nums">{average === null ? '-' : average.toFixed(1)}</strong>점
      </p>
      <ol className="mt-2 grid grid-cols-5 gap-2 text-center text-base tabular-nums">
        {rows.map((row, index) => (
          <li key={index} className="min-w-0">
            <p className="font-bold whitespace-nowrap">{row.count}명</p>
            <div className="flex h-16 items-end border-b-2 border-line">
              <div className="w-full rounded-t-[4px] bg-bar" style={{ height: `${(row.count / most) * 100}%` }} />
            </div>
            <p className="text-ink-soft">{index + 1}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** 많이 나온 답을 크게 적는다. 숨긴 답은 여기에도 나오지 않는다. */
function Words({ code, questionId, values }: { code: string; questionId: string; values: AnswerValue[] }) {
  const { hidden, failed } = useHiddenWords(code, questionId);
  if (failed) {
    return (
      <p role="alert" className="font-semibold text-danger">
        결과를 불러오지 못했습니다. 화면을 새로고침해 주세요.
      </p>
    );
  }
  if (!hidden) return <p className="text-ink-soft">불러오는 중</p>;
  const words = tallyWords(values).filter((word) => !hidden.includes(word.key));
  if (words.length === 0) return <p className="text-ink-soft">보여 줄 답이 없습니다.</p>;
  const most = words[0]!.count;
  return (
    <div>
      <ul className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        {words.slice(0, WORDS).map((word) => (
          <li
            key={word.key}
            className="leading-tight font-bold"
            style={{ fontSize: `${1 + Math.sqrt(word.count / most) * 0.75}rem` }}
          >
            {word.label}{' '}
            <span className="text-base font-semibold text-ink-soft tabular-nums">{word.count}명</span>
          </li>
        ))}
      </ul>
      {words.length > WORDS && (
        <p className="mt-2 text-base text-ink-soft">외 {words.length - WORDS}가지</p>
      )}
    </div>
  );
}

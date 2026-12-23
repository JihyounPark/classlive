import type { AnswerValue, LiveQuestion } from '../data';
import { ChoiceResult } from './ChoiceResult';
import { ChoiceCompare, ScaleCompare, ShortCompare } from './CompareResult';
import { PieResult } from './PieResult';
import { ScaleResult } from './ScaleResult';
import { ShortResult } from './ShortResult';
import { tallyChoices } from './tally';
import { useChoiceView } from './useChoiceView';
import { ViewSwitch } from './ViewSwitch';

export const CHOICE_VIEWS = [
  { value: 'bar', label: '막대' },
  { value: 'pie', label: '원' },
] as const;

/** 다시 투표한 문제에서 두 화면에 보일 결과 */
export const SHOWN = [
  { value: 'first', label: '처음만' },
  { value: 'second', label: '다시만' },
  { value: 'both', label: '둘 다' },
] as const;

/** 문제와 보기. showResult이면 통계도 함께 보인다. */
export function QuestionBoard({
  code,
  live,
  values,
  first,
  showResult,
  readOnly,
}: {
  code: string;
  live: LiveQuestion;
  values: AnswerValue[];
  /** 다시 투표한 문제에서 처음 낸 답. 처음 투표뿐이면 null */
  first: AnswerValue[] | null;
  showResult: boolean;
  readOnly: boolean;
}) {
  const [view, setView] = useChoiceView();
  const onlyFirst = first !== null && live.shown === 'first';
  const compared = showResult && first !== null && live.shown === 'both' ? first : null;
  const shownValues = onlyFirst ? first : values;
  const rows = live.type === 'choice' ? tallyChoices(live.options, shownValues) : [];
  const words = (questionId: string, answers: AnswerValue[]) => (
    <ShortResult code={code} questionId={questionId} values={answers} readOnly={readOnly} />
  );

  function result() {
    if (compared) {
      if (live.type === 'scale') {
        return <ScaleCompare ends={live.options} first={compared} second={values} />;
      }
      if (live.type === 'short') {
        return (
          <ShortCompare first={words(live.baseId, compared)} second={words(live.questionId, values)} />
        );
      }
      return (
        <ChoiceCompare options={live.options} first={compared} second={values} correct={live.answer} />
      );
    }
    if (live.type === 'scale') {
      return <ScaleResult ends={live.options} values={shownValues} showResult={showResult} />;
    }
    if (live.type === 'short') {
      return showResult ? (
        words(onlyFirst ? live.baseId : live.questionId, shownValues)
      ) : (
        <p className="m-auto text-center text-4xl font-semibold text-ink-soft">
          휴대폰에 답을 써 주세요.
        </p>
      );
    }
    return showResult && view === 'pie' ? (
      <PieResult rows={rows} correct={live.answer} />
    ) : (
      <ChoiceResult rows={rows} showResult={showResult} correct={live.answer} />
    );
  }

  return (
    <section className="flex flex-1 flex-col px-[clamp(1.25rem,4vw,4rem)] py-4 sm:py-[clamp(1.5rem,4vh,3rem)]">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-x-4 gap-y-3 sm:mb-8 sm:gap-x-8">
        <h1 className="min-w-0 flex-1 basis-52 text-2xl leading-tight sm:basis-80 sm:text-[clamp(2.5rem,4vw,4.5rem)] font-bold text-balance">
          {live.text}
          {first && (
            <span className="ml-4 inline-block rounded-lg bg-accent-wash px-3 py-1 align-middle text-lg text-accent-deep sm:text-2xl">
              {live.open || !showResult ? '두 번째 투표' : { first: '처음 결과', second: '다시 투표한 결과', both: '처음과 다시' }[live.shown]}
            </span>
          )}
        </h1>
        {/* 두 결과를 한 그래프에 견줄 때는 막대만 쓴다. */}
        {showResult && live.type === 'choice' && !compared && (
          <ViewSwitch label="차트 모양" options={CHOICE_VIEWS} value={view} onChange={setView} />
        )}
      </div>
      {result()}
    </section>
  );
}

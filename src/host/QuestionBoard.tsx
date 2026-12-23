import type { AnswerValue, LiveQuestion } from '../data';
import { ChoiceResult } from './ChoiceResult';
import { PieResult } from './PieResult';
import { ScaleResult } from './ScaleResult';
import { ShortResult } from './ShortResult';
import { tallyChoices } from './tally';
import { useChoiceView } from './useChoiceView';
import { ViewSwitch } from './ViewSwitch';

const CHOICE_VIEWS = [
  { value: 'bar', label: '막대' },
  { value: 'pie', label: '원' },
] as const;

/** 문제와 보기. showResult이면 통계도 함께 보인다. */
export function QuestionBoard({
  code,
  live,
  values,
  showResult,
  readOnly,
}: {
  code: string;
  live: LiveQuestion;
  values: AnswerValue[];
  showResult: boolean;
  readOnly: boolean;
}) {
  const [view, setView] = useChoiceView();
  const rows = live.type === 'choice' ? tallyChoices(live.options, values) : [];

  function result() {
    if (live.type === 'scale') {
      return <ScaleResult ends={live.options} values={values} showResult={showResult} />;
    }
    if (live.type === 'short') {
      return showResult ? (
        <ShortResult code={code} questionId={live.questionId} values={values} readOnly={readOnly} />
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
    <section className="flex flex-1 flex-col px-[clamp(1.25rem,4vw,4rem)] py-[clamp(1.5rem,4vh,3rem)]">
      <div className="mb-8 flex flex-wrap items-start justify-between gap-x-8 gap-y-4">
        <h1 className="min-w-0 flex-1 basis-80 text-3xl leading-tight sm:text-[clamp(2.5rem,4vw,4.5rem)] font-bold text-balance">
          {live.text}
        </h1>
        {showResult && live.type === 'choice' && (
          <ViewSwitch label="차트 모양" options={CHOICE_VIEWS} value={view} onChange={setView} />
        )}
      </div>
      {result()}
    </section>
  );
}

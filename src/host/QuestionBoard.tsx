import type { AnswerValue, ChoiceView, LiveQuestion } from '../data';
import { ChoiceResult } from './ChoiceResult';
import { ChoiceCompare, ScaleCompare, ShortCompare } from './CompareResult';
import { PieResult } from './PieResult';
import { ScaleResult } from './ScaleResult';
import { ShortResult } from './ShortResult';
import { tallyChoices } from './tally';
import { t } from '../i18n';

export const CHOICE_VIEWS = [
  { value: 'bar', get label() { return t('막대'); } },
  { value: 'pie', get label() { return t('원'); } },
] as const;

/** 다시 투표한 문제에서 두 화면에 보일 결과 */
export const SHOWN = [
  { value: 'first', get label() { return t('처음만'); } },
  { value: 'second', get label() { return t('다시만'); } },
  { value: 'both', get label() { return t('둘 다'); } },
] as const;

/** 문제와 보기. showResult이면 통계도 함께 보인다. */
export function QuestionBoard({
  code,
  live,
  values,
  first,
  showResult,
  readOnly,
  view,
}: {
  code: string;
  live: LiveQuestion;
  values: AnswerValue[];
  /** 다시 투표한 문제에서 처음 낸 답. 처음 투표뿐이면 null */
  first: AnswerValue[] | null;
  showResult: boolean;
  /** 강의실 화면. 버튼 없이 보기만 한다. */
  readOnly: boolean;
  /** 객관식 차트 모양 */
  view: ChoiceView;
}) {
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
        <p className="m-auto text-center text-4xl font-semibold text-ink-soft">{t('휴대폰에 답을 써 주세요.')}</p>
      );
    }
    return showResult && view === 'pie' ? (
      <PieResult rows={rows} correct={live.answer} />
    ) : (
      <ChoiceResult rows={rows} showResult={showResult} correct={live.answer} />
    );
  }

  return (
    // 글자 크기는 창이 아니라 이 칸의 폭을 따른다. 교수 화면의 한 칸에서도 같은 부품을 쓴다.
    <section className="@container flex min-w-0 flex-1 flex-col">
      <div
        className={`flex flex-1 flex-col ${
          readOnly ? 'px-[clamp(1.25rem,4cqw,4rem)] py-4 @2xl:py-[clamp(1.5rem,4vh,3rem)]' : 'py-2'
        }`}
      >
        <div className="mb-4 flex flex-wrap items-start justify-between gap-x-4 gap-y-3 @2xl:mb-8 @2xl:gap-x-8">
          <h1 className="min-w-0 flex-1 basis-52 text-2xl leading-tight @2xl:basis-80 @2xl:text-[clamp(2.5rem,4cqw,4.5rem)] font-bold text-balance">
            {live.text}
            {first && (
              <span className="ml-4 inline-block rounded-lg bg-accent-wash px-3 py-1 align-middle text-lg text-accent-deep @2xl:text-2xl">
                {live.open || !showResult ? t('두 번째 투표') : { first: t('처음 결과'), second: t('다시 투표한 결과'), both: t('처음과 다시') }[live.shown]}
              </span>
            )}
          </h1>
        </div>
        {result()}
      </div>
    </section>
  );
}

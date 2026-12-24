import type { AnswerValue, ChoiceView, SavedQuestion } from '../data';
import { CorrectBadge } from '../ui/CorrectBadge';
import { color, Pie } from './PieResult';
import { CHOICE_VIEWS } from './QuestionBoard';
import { tallyChoices, tallyScale, type TallyRow } from './tally';
import { tallyWords } from './words';
import { ViewSwitch } from './ViewSwitch';
import { t } from '../i18n';

const WORDS = 8;

/** 한 문제의 결과를 줄여 보이는 칸. onPick이 있으면 어디를 눌러도 이 문제를 고른다. */
export function ResultCard({
  question,
  number,
  values,
  count = values.length,
  hidden,
  view,
  shown = false,
  problem = null,
  disabled = false,
  onPick,
  onView,
}: {
  question: SavedQuestion;
  number: number;
  values: AnswerValue[];
  /** 숨긴 답을 미리 뺀 values를 넘길 때, 빼기 전의 응답 수 */
  count?: number;
  /** 화면에서 숨긴 답. null이면 아직 읽는 중 */
  hidden: string[] | null;
  /** 객관식과 척도의 차트 모양 */
  view: ChoiceView;
  /** 강의실 화면에 떠 있다. */
  shown?: boolean;
  problem?: string | null;
  disabled?: boolean;
  onPick?: () => void;
  /** 있으면 이 문제의 차트 모양을 고르는 버튼을 보인다. */
  onView?: (view: ChoiceView) => void;
}) {
  function result() {
    if (problem) {
      return (
        <p role="alert" className="font-semibold text-danger">
          {problem}
        </p>
      );
    }
    if (question.type === 'choice') {
      return <Choices options={question.options} values={values} correct={question.answer} view={view} />;
    }
    if (question.type === 'scale') return <Scale values={values} view={view} />;
    return <Words values={values} hidden={hidden} />;
  }

  const title = `${number}. ${question.text}`;
  return (
    <li
      className={`relative flex min-w-0 flex-col gap-3 rounded-2xl border-2 p-3 transition-colors focus-within:border-accent sm:p-4 ${
        shown ? 'border-accent bg-accent-wash' : `border-line bg-surface ${onPick && !disabled ? 'hover:border-accent' : ''}`
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-x-3 text-base font-semibold text-ink-soft">
        <span className="tabular-nums">{t('응답')}{' '}{count}{t('명')}{question.revoted && t(' · 다시 투표함')}
        </span>
        {shown && <span className="text-accent-deep">{t('강의실에 표시 중')}</span>}
        {onView && question.type !== 'short' && (
          <ViewSwitch compact label={t('{1}번 차트 모양', number)} options={CHOICE_VIEWS} value={view} onChange={onView} />
        )}
      </div>
      <h3 className="text-lg leading-snug font-bold">
        {onPick ? (
          // 누르는 자리를 칸 전체로 넓힌다.
          <button
            type="button"
            aria-pressed={shown}
            disabled={disabled}
            onClick={onPick}
            className="line-clamp-3 w-full text-left after:absolute after:inset-0 after:rounded-2xl"
          >
            {title}
          </button>
        ) : (
          title
        )}
      </h3>
      {result()}
    </li>
  );
}

/** 원그래프와, 조각마다 이름과 수를 적은 목록 */
export function PieList({ rows, correct }: { rows: TallyRow[]; correct: number | null }) {
  return (
    <div className="flex flex-wrap items-center gap-4">
      <Pie rows={rows} className="mx-auto w-28 sm:w-32" />
      <ol className="grid min-w-0 flex-1 basis-32 gap-1.5">
        {rows.map((row, index) => (
          <li key={index} className="flex items-start gap-2 text-base leading-tight font-semibold">
            <span aria-hidden className="mt-0.5 size-4 shrink-0 rounded" style={{ background: color(index) }} />
            <span className="line-clamp-2 min-w-0 flex-1">
              {row.label}
              {index === correct && <CorrectBadge />}
            </span>
            <span className="shrink-0 text-right whitespace-nowrap tabular-nums">
              <strong>{t('{1}명', row.count)}</strong> <span className="text-ink-soft">{row.percent}%</span>
            </span>
          </li>
        ))}
      </ol>
    </div>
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
      <PieList rows={rows.map((row, index) => ({ ...row, label: `${index + 1}. ${row.label}` }))} correct={correct} />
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
              <strong className="inline-block min-w-10 text-right">{t('{1}명', row.count)}</strong>{' '}
              <span className="inline-block w-11 text-right text-ink-soft">{row.percent}%</span>
            </span>
          </div>
        </li>
      ))}
    </ol>
  );
}

function Scale({ values, view }: { values: AnswerValue[]; view: ChoiceView }) {
  const { rows, average } = tallyScale(values);
  const most = Math.max(1, ...rows.map((row) => row.count));
  return (
    <div>
      <p className="text-base font-semibold">{t('평균')}{' '}
        <strong className="text-2xl tabular-nums">{average === null ? '-' : average.toFixed(1)}</strong>{t('점')}</p>
      {view === 'pie' ? (
        <div className="mt-2">
          <PieList rows={rows.map((row) => ({ ...row, label: t('{1}점', row.label) }))} correct={null} />
        </div>
      ) : (
        <ol className="mt-2 grid grid-cols-5 gap-2 text-center text-base tabular-nums">
          {rows.map((row, index) => (
            <li key={index} className="min-w-0">
              <p className="font-bold whitespace-nowrap">{t('{1}명', row.count)}</p>
              <div className="flex h-16 items-end border-b-2 border-line">
                <div className="w-full rounded-t-[4px] bg-bar" style={{ height: `${(row.count / most) * 100}%` }} />
              </div>
              <p className="text-ink-soft">{index + 1}</p>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

/** 많이 나온 답을 크게 적는다. 숨긴 답은 여기에도 나오지 않는다. */
export function Words({ values, hidden }: { values: AnswerValue[]; hidden: string[] | null }) {
  if (!hidden) return <p className="text-ink-soft">{t('불러오는 중')}</p>;
  const words = tallyWords(values).filter((word) => !hidden.includes(word.key));
  if (words.length === 0) return <p className="text-ink-soft">{t('보여 줄 답이 없습니다.')}</p>;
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
            <span className="text-base font-semibold text-ink-soft tabular-nums">{t('{1}명', word.count)}</span>
          </li>
        ))}
      </ul>
      {words.length > WORDS && (
        <p className="mt-2 text-base text-ink-soft">{t('외 {1}가지', words.length - WORDS)}</p>
      )}
    </div>
  );
}

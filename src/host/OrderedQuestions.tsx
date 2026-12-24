import type { LibraryQuestion } from '../data';
import { SMALL } from './buttons';
import { move } from './pick';
import { t } from '../i18n';

/** 고른 문제의 순서를 바꾼다. */
export function OrderedQuestions({
  label,
  questions,
  onChange,
}: {
  label: string;
  questions: LibraryQuestion[];
  onChange: (ids: string[]) => void;
}) {
  const ids = questions.map((question) => question.id);
  return (
    <ol aria-label={label} className="grid grid-cols-1 gap-2">
      {questions.map((question, index) => (
        <li
          key={question.id}
          className="flex min-h-14 items-center gap-3 rounded-xl border-2 border-line bg-surface px-3 py-1.5"
        >
          <span className="grid h-8 min-w-8 shrink-0 place-items-center rounded-lg bg-track px-1 text-base font-bold tabular-nums">
            {index + 1}
          </span>
          <span className="min-w-0 flex-1 text-lg leading-snug font-semibold">{question.text}</span>
          <button
            type="button"
            className={`${SMALL} shrink-0`}
            aria-label={t('{1}번 문제 위로', index + 1)}
            disabled={index === 0}
            onClick={() => onChange(move(ids, index, -1))}
          >
            ▲
          </button>
          <button
            type="button"
            className={`${SMALL} shrink-0`}
            aria-label={t('{1}번 문제 아래로', index + 1)}
            disabled={index === questions.length - 1}
            onClick={() => onChange(move(ids, index, 1))}
          >
            ▼
          </button>
        </li>
      ))}
    </ol>
  );
}

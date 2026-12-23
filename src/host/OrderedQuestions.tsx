import type { LibraryQuestion } from '../data';
import { SMALL } from './buttons';

/** 고른 문제의 순서를 바꾸거나 빼고, 나머지에서 다시 넣는다. */
export function OrderedQuestions({
  label,
  restLabel,
  chosen,
  rest,
  onChange,
}: {
  label: string;
  restLabel: string;
  chosen: LibraryQuestion[];
  rest: LibraryQuestion[];
  onChange: (ids: string[]) => void;
}) {
  const ids = chosen.map((question) => question.id);

  function move(index: number, by: 1 | -1) {
    const next = [...ids];
    const [moved] = next.splice(index, 1);
    next.splice(index + by, 0, moved!);
    onChange(next);
  }

  return (
    <>
      <ol aria-label={label} className="mt-2 grid gap-2">
        {chosen.map((question, index) => (
          <li
            key={question.id}
            className="flex flex-wrap items-center gap-2 rounded-xl bg-accent-wash px-4 py-2"
          >
            <span className="min-w-0 flex-1 basis-48 text-lg font-semibold">
              {index + 1}. {question.text}
            </span>
            <button
              type="button"
              className={SMALL}
              aria-label={`${index + 1}번 문제 위로`}
              disabled={index === 0}
              onClick={() => move(index, -1)}
            >
              ▲
            </button>
            <button
              type="button"
              className={SMALL}
              aria-label={`${index + 1}번 문제 아래로`}
              disabled={index === chosen.length - 1}
              onClick={() => move(index, 1)}
            >
              ▼
            </button>
            <button
              type="button"
              className={SMALL}
              aria-label={`${index + 1}번 문제 빼기`}
              onClick={() => onChange(ids.filter((id) => id !== question.id))}
            >
              빼기
            </button>
          </li>
        ))}
      </ol>
      {rest.length > 0 && (
        <>
          <h3 className="mt-6 text-xl font-bold">{restLabel}</h3>
          <div className="mt-2 grid gap-2">
            {rest.map((question) => (
              <button
                key={question.id}
                type="button"
                className="flex min-h-14 items-center justify-between gap-3 rounded-xl border-2 border-line bg-surface px-4 py-2 text-left text-lg font-semibold hover:bg-accent-wash"
                onClick={() => onChange([...ids, question.id])}
              >
                <span className="min-w-0">{question.text}</span>
                <span className="shrink-0 text-accent-deep">넣기</span>
              </button>
            ))}
          </div>
        </>
      )}
    </>
  );
}

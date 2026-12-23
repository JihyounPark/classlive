import { useState, type FormEvent } from 'react';
import type { LibraryQuestion, QuestionGroup } from '../data';
import { FIELD, PRIMARY, SECONDARY, SMALL } from './buttons';
import { useAction } from './useAction';

/** 그룹의 이름, 들어갈 문제, 내는 순서를 정한다. */
export function GroupForm({
  group,
  questions,
  onSave,
  onCancel,
}: {
  group?: QuestionGroup;
  questions: LibraryQuestion[];
  onSave: (group: Omit<QuestionGroup, 'id'>) => Promise<void>;
  onCancel: () => void;
}) {
  const [title, setTitle] = useState(group?.title ?? '');
  const [ids, setIds] = useState(group?.questionIds ?? []);
  const { busy, error, run } = useAction();
  const chosen = ids.flatMap((id) => questions.find((question) => question.id === id) ?? []);
  const rest = questions.filter((question) => !ids.includes(question.id));
  const ready = title.trim() !== '' && chosen.length > 0;

  function move(index: number, by: 1 | -1) {
    const next = chosen.map((question) => question.id);
    const [moved] = next.splice(index, 1);
    next.splice(index + by, 0, moved!);
    setIds(next);
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!ready) return;
    void run(() => onSave({ title: title.trim(), questionIds: chosen.map((question) => question.id) }));
  }

  return (
    <form onSubmit={submit} className="rounded-3xl border border-line bg-surface p-5 sm:p-8">
      <fieldset disabled={busy} className="min-w-0">
        <label htmlFor="group-title" className="text-2xl font-bold">
          그룹 이름
        </label>
        <input
          id="group-title"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          maxLength={40}
          autoComplete="off"
          placeholder="예: 3주차 복습 퀴즈"
          className={`${FIELD} mt-3 h-14`}
        />
        <h3 className="mt-6 text-xl font-bold">그룹에 넣은 문제 {chosen.length}개</h3>
        {chosen.length === 0 && (
          <p className="mt-2 text-lg text-ink-soft">아래에서 넣을 문제를 눌러 주세요. 이 순서대로 냅니다.</p>
        )}
        <ol aria-label="그룹에 넣은 문제" className="mt-2 grid gap-2">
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
                onClick={() => setIds(ids.filter((id) => id !== question.id))}
              >
                빼기
              </button>
            </li>
          ))}
        </ol>
        {rest.length > 0 && (
          <>
            <h3 className="mt-6 text-xl font-bold">넣을 문제 고르기</h3>
            <div className="mt-2 grid gap-2">
              {rest.map((question) => (
                <button
                  key={question.id}
                  type="button"
                  className="flex min-h-14 items-center justify-between gap-3 rounded-xl border-2 border-line px-4 py-2 text-left text-lg font-semibold hover:bg-accent-wash"
                  onClick={() => setIds([...ids, question.id])}
                >
                  <span className="min-w-0">{question.text}</span>
                  <span className="shrink-0 text-accent-deep">넣기</span>
                </button>
              ))}
            </div>
          </>
        )}
        <div className="mt-6 flex flex-wrap gap-3">
          <button type="submit" disabled={!ready || busy} className={`${PRIMARY} flex-1`}>
            {busy ? '저장하는 중' : '그룹 저장'}
          </button>
          <button type="button" className={SECONDARY} disabled={busy} onClick={onCancel}>
            취소
          </button>
        </div>
        {error && (
          <p role="alert" className="mt-3 text-lg font-semibold text-danger">
            {error}
          </p>
        )}
      </fieldset>
    </form>
  );
}

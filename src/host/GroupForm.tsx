import { useState, type FormEvent } from 'react';
import type { LibraryQuestion, QuestionGroup } from '../data';
import { FIELD, PRIMARY, SECONDARY } from './buttons';
import { OrderedQuestions } from './OrderedQuestions';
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
        <OrderedQuestions
          label="그룹에 넣은 문제"
          restLabel="넣을 문제 고르기"
          chosen={chosen}
          rest={rest}
          onChange={setIds}
        />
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

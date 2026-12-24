import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import type { LibraryQuestion, QuestionGroup } from '../data';
import { FIELD, PRIMARY, SECONDARY } from './buttons';
import { OrderedQuestions } from './OrderedQuestions';
import { BOX } from './QuestionPicker';
import { useAction } from './useAction';
import { t } from '../i18n';

/** 그룹의 이름, 들어갈 문제, 내는 순서를 정한다. */
export function GroupForm({
  group,
  questions,
  onSave,
  onCancel,
  onDirty,
  extra,
}: {
  group?: QuestionGroup;
  questions: LibraryQuestion[];
  onSave: (group: Omit<QuestionGroup, 'id'>) => Promise<void>;
  /** 없으면 취소 버튼을 두지 않는다. */
  onCancel?: () => void;
  /** 저장하지 않은 내용이 있는지 알린다. */
  onDirty?: (dirty: boolean) => void;
  /** 버튼 줄 끝에 더 놓을 것 */
  extra?: ReactNode;
}) {
  const [title, setTitle] = useState(group?.title ?? '');
  const [ids, setIds] = useState(group?.questionIds ?? []);
  const { busy, error, run } = useAction();
  const chosen = ids.flatMap((id) => questions.find((question) => question.id === id) ?? []);
  const ready = title.trim() !== '' && chosen.length > 0;

  // 저장하는 동안에는 이미 보낸 내용이므로 버릴지 묻지 않는다.
  const dirty =
    !busy &&
    (title !== (group?.title ?? '') || JSON.stringify(ids) !== JSON.stringify(group?.questionIds ?? []));
  useEffect(() => {
    onDirty?.(dirty);
    return () => onDirty?.(false);
    // 알리는 함수는 그릴 때마다 새로 만들어지므로 지켜보지 않는다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dirty]);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!ready) return;
    void run(() => onSave({ title: title.trim(), questionIds: chosen.map((question) => question.id) }));
  }

  return (
    <form onSubmit={submit} className="rounded-3xl border border-line bg-surface p-5 sm:p-8">
      <fieldset disabled={busy} className="min-w-0">
        <label htmlFor="group-title" className="block text-2xl font-bold">{t('그룹 이름')}</label>
        <input
          id="group-title"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          maxLength={40}
          autoComplete="off"
          placeholder={t('예: 3주차 복습 퀴즈')}
          className={`${FIELD} mt-3 h-14 max-w-xl`}
        />
        <div className="mt-6 grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
          <section className="min-w-0">
            <h3 className="text-xl font-bold">{t('문제 고르기')}</h3>
            <div className="mt-3 grid grid-cols-1 gap-2">
              {questions.map((question) => (
                <label
                  key={question.id}
                  className="flex min-h-14 cursor-pointer items-center gap-3 rounded-xl border-2 border-line bg-surface px-4 py-2 has-checked:border-accent has-checked:bg-accent-wash"
                >
                  <input
                    type="checkbox"
                    className={BOX}
                    checked={ids.includes(question.id)}
                    onChange={() =>
                      setIds(
                        ids.includes(question.id)
                          ? ids.filter((id) => id !== question.id)
                          : [...ids, question.id],
                      )
                    }
                  />
                  <span className="min-w-0 flex-1 text-lg leading-snug font-semibold">{question.text}</span>
                </label>
              ))}
            </div>
          </section>
          <section className="min-w-0">
            <h3 className="text-xl font-bold">{t('내는 순서 ({1}개)', chosen.length)}</h3>
            <p className="mt-1 mb-3 text-base text-ink-soft">
              {chosen.length ? t('위에서부터 차례로 냅니다.') : t('넣을 문제를 체크하면 여기에 차례로 나타납니다.')}
            </p>
            <OrderedQuestions label={t('그룹에 넣은 문제')} questions={chosen} onChange={setIds} />
          </section>
        </div>
        <div className="mt-6 flex flex-wrap gap-3">
          <button type="submit" disabled={!ready || busy} className={`${PRIMARY} max-sm:flex-1 sm:min-w-56`}>
            {busy ? t('저장하는 중') : t('그룹 저장')}
          </button>
          {onCancel && (
            <button type="button" className={SECONDARY} disabled={busy} onClick={onCancel}>{t('취소')}</button>
          )}
          {extra}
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

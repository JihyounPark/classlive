import { useState, type FormEvent } from 'react';
import { backend, type QuestionDraft, type SavedQuestion } from '../data';
import { FIELD, PRIMARY, SECONDARY } from './buttons';
import { ConfirmDelete } from './ConfirmDelete';
import { useAction } from './useAction';
import { ViewSwitch } from './ViewSwitch';

const TYPES = [
  { value: 'choice', label: '객관식' },
  { value: 'scale', label: '척도 1~5' },
  { value: 'short', label: '주관식' },
] as const;

const MIN_OPTIONS = 2;
const MAX_OPTIONS = 6;

const SCALE_ENDS = ['전혀 아니다', '매우 그렇다'];

/** question이 있으면 고치고, 없으면 새로 만든다. */
export function QuestionForm({
  code,
  question,
  onDone,
  onStart,
}: {
  code: string;
  question?: SavedQuestion;
  onDone: (notice: string) => void;
  onStart: (question: SavedQuestion) => void;
}) {
  const [type, setType] = useState<QuestionDraft['type']>(question?.type ?? 'choice');
  const [ends, setEnds] = useState(question?.type === 'scale' ? question.options : SCALE_ENDS);
  const [text, setText] = useState(question?.text ?? '');
  const [options, setOptions] = useState(() => {
    const saved = question?.type === 'choice' ? question.options : [];
    return [...saved, ...Array<string>(Math.max(0, 4 - saved.length)).fill('')];
  });
  /** 답이 지워지는 수정이라 확인을 받는 중인 내용 */
  const [confirming, setConfirming] = useState<QuestionDraft | null>(null);
  const { busy, error, run } = useAction();

  // 비워 둔 보기는 빼고 낸다.
  const filled = options.map((option) => option.trim()).filter(Boolean);
  const sent = { choice: filled, scale: ends.map((end) => end.trim()), short: [] }[type];
  const ready = text.trim() !== '' && (type !== 'choice' || filled.length >= MIN_OPTIONS);
  const draft = { type, text: text.trim(), options: sent };

  function clear() {
    setText('');
    setOptions(['', '', '', '']);
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!ready) return;
    void run(async () => {
      if (!question) {
        await backend.addQuestion(code, draft);
        clear();
        onDone('저장했습니다. 다음 문제를 이어서 쓸 수 있습니다.');
        return;
      }
      const losesAnswers =
        draft.type !== question.type ||
        (draft.type === 'choice' && JSON.stringify(draft.options) !== JSON.stringify(question.options));
      if (losesAnswers && (await backend.countAnswers(code, question.id)) > 0) {
        setConfirming(draft);
        return;
      }
      await backend.updateQuestion(code, question, draft);
      onDone('고쳤습니다.');
    });
  }

  function startNow() {
    void run(async () => {
      const saved = await backend.addQuestion(code, draft);
      clear();
      onStart(saved);
    });
  }

  return (
    <form onSubmit={submit} className="rounded-3xl border border-line bg-surface p-5 sm:p-8">
      {/* 저장하는 동안 쓴 글은 저장이 끝날 때 지워지므로 입력을 막는다. */}
      <fieldset disabled={busy} className="min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label htmlFor="question" className="text-2xl font-bold">
          문제
        </label>
        <ViewSwitch label="문제 유형" options={TYPES} value={type} onChange={setType} />
      </div>
      <textarea
        id="question"
        value={text}
        onChange={(event) => setText(event.target.value)}
        maxLength={120}
        rows={2}
        placeholder="학생에게 물어볼 내용을 쓰세요"
        className={`${FIELD} mt-3 resize-none py-3`}
      />
      {type === 'choice' && (
        <>
          <div className="mt-4 grid gap-2">
            {options.map((option, index) => (
              <input
                key={index}
                aria-label={`보기 ${index + 1}`}
                value={option}
                onChange={(event) =>
                  setOptions(options.map((old, i) => (i === index ? event.target.value : old)))
                }
                maxLength={40}
                autoComplete="off"
                placeholder={`보기 ${index + 1}`}
                className={`${FIELD} h-12`}
              />
            ))}
          </div>
          {options.length < MAX_OPTIONS && (
            <button
              type="button"
              className="mt-1 min-h-12 text-lg font-semibold text-accent-deep underline underline-offset-4"
              onClick={() => setOptions([...options, ''])}
            >
              보기 추가
            </button>
          )}
          <p className="mt-2 text-base text-ink-soft">
            보기는 2개 이상 쓰세요. 비워 둔 보기는 학생에게 보이지 않습니다.
          </p>
        </>
      )}
      {type === 'scale' && (
        <div className="mt-4 grid grid-cols-2 gap-3">
          {['1점의 뜻', '5점의 뜻'].map((label, index) => (
            <label key={label} className="text-base font-semibold text-ink-soft">
              {label}
              <input
                value={ends[index]}
                onChange={(event) =>
                  setEnds(ends.map((old, i) => (i === index ? event.target.value : old)))
                }
                maxLength={20}
                autoComplete="off"
                className={`${FIELD} mt-1 h-12 text-ink`}
              />
            </label>
          ))}
        </div>
      )}
      {type === 'short' && (
        <p className="mt-4 text-base text-ink-soft">
          학생이 40자까지 직접 씁니다. 결과는 워드클라우드로 나타납니다.
        </p>
      )}
      <div className="mt-4 flex flex-wrap gap-3">
        <button type="submit" disabled={!ready || busy} className={`${PRIMARY} flex-1`}>
          {busy ? '저장하는 중' : question ? '고친 내용 저장' : '목록에 저장'}
        </button>
        {question ? (
          <button type="button" className={SECONDARY} disabled={busy} onClick={() => onDone('')}>
            취소
          </button>
        ) : (
          <button type="button" className={SECONDARY} disabled={!ready || busy} onClick={startNow}>
            저장하고 바로 시작
          </button>
        )}
      </div>
      {error && (
        <p role="alert" className="mt-3 text-lg font-semibold text-danger">
          {error}
        </p>
      )}
      </fieldset>
      {confirming && question && (
        <ConfirmDelete
          title="받은 답을 지우고 고칠까요?"
          confirm="지우고 고치기"
          count={() => backend.countAnswers(code, question.id)}
          describe={(answers) =>
            `유형이나 보기를 바꾸면 이 문제에서 받은 답 ${answers}개가 맞지 않게 되어 지워집니다.`
          }
          onConfirm={async () => {
            await backend.updateQuestion(code, question, confirming);
            onDone('고쳤습니다.');
          }}
          onClose={() => setConfirming(null)}
        />
      )}
    </form>
  );
}

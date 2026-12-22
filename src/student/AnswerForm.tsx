import { useState } from 'react';
import { AnswerClosedError, backend, type LiveQuestion, type Room } from '../data';
import { useMyAnswer } from '../data/hooks';

export function AnswerForm({ room, live }: { room: Room; live: LiveQuestion }) {
  const saved = useMyAnswer(room.code, live.questionId);
  const [draft, setDraft] = useState<number | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submitted = typeof saved === 'number';
  // 마감 뒤에는 고르기만 하고 내지 않은 답이 낸 답처럼 보이지 않게 한다.
  const selected = live.open ? (draft ?? saved ?? null) : (saved ?? null);
  const changed = draft !== null && draft !== saved;

  async function submit() {
    if (draft === null || sending) return;
    setSending(true);
    setError(null);
    try {
      await backend.submitAnswer(room.code, live.questionId, draft);
      setDraft(null);
    } catch (reason) {
      if (!(reason instanceof AnswerClosedError)) {
        setError('저장하지 못했습니다. 다시 눌러 주세요.');
      }
    } finally {
      setSending(false);
    }
  }

  function status() {
    if (error) return error;
    if (!live.open) return submitted ? '표시된 답으로 제출되었습니다.' : '제출한 답이 없습니다.';
    if (submitted && !changed) return '제출되었습니다. 마감 전까지 바꿀 수 있습니다.';
    if (submitted) return '아직 바뀌지 않았습니다. 아래 버튼을 눌러 주세요.';
    return selected === null ? '답을 하나 고르세요.' : '아래 버튼을 눌러야 제출됩니다.';
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col">
      <div className="flex-1 px-5 pt-6 pb-8">
        <p className="text-base font-semibold text-ink-soft">
          {room.title} · {room.code}번 방
        </p>
        <h1 className="mt-3 text-[1.75rem] leading-snug font-bold">{live.text}</h1>

        <div role="radiogroup" aria-label="보기" className="mt-7 grid gap-3">
          {live.options.map((option, index) => {
            const active = selected === index;
            return (
              <button
                key={index}
                type="button"
                role="radio"
                aria-checked={active}
                disabled={!live.open || sending || saved === undefined}
                onClick={() => {
                  setDraft(index);
                  setError(null);
                }}
                className={`flex min-h-16 items-center gap-4 rounded-2xl border-2 px-4 py-3 text-left text-xl font-semibold transition-colors ${
                  active
                    ? 'border-accent bg-accent-wash'
                    : `border-line bg-surface ${live.open ? '' : 'text-ink-soft'}`
                }`}
              >
                <span
                  className={`grid size-9 shrink-0 place-items-center rounded-lg text-lg font-bold tabular-nums ${
                    active ? 'bg-accent text-white' : 'bg-track text-ink'
                  }`}
                >
                  {index + 1}
                </span>
                <span className="min-w-0">{option}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="sticky bottom-0 border-t border-line bg-surface px-5 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        {!live.open && <p className="text-xl font-bold">답변이 마감되었습니다</p>}
        <p
          role="status"
          className={`text-base font-semibold ${
            error
              ? 'text-danger'
              : live.open && submitted && !changed
                ? 'text-open'
                : 'text-ink-soft'
          }`}
        >
          {status()}
        </p>
        {live.open && (
          <button
            type="button"
            onClick={() => void submit()}
            disabled={!changed || sending}
            className="mt-3 h-16 w-full rounded-2xl bg-accent text-xl font-bold text-white transition-colors active:bg-accent-deep disabled:bg-track disabled:text-ink-soft"
          >
            {sending
              ? '보내는 중'
              : submitted
                ? changed
                  ? '이 답으로 바꾸기'
                  : '제출됨'
                : '제출하기'}
          </button>
        )}
      </div>
    </main>
  );
}

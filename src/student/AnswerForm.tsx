import { useEffect, useState, type FormEvent } from 'react';
import { AnswerClosedError, backend, type AnswerValue, type LiveQuestion, type Room } from '../data';
import { useMyAnswer } from '../data/hooks';
import { AppName } from '../ui/AppName';
import { CorrectBadge } from '../ui/CorrectBadge';
import { useLasting } from '../ui/useLasting';

export function AnswerForm({
  room,
  live,
  connected,
}: {
  room: Room;
  live: LiveQuestion;
  connected: boolean;
}) {
  const saved = useMyAnswer(room.code, live.questionId);
  const [draft, setDraft] = useState<AnswerValue | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const slow = useLasting(sending, 5000);

  // 답하기 전이라도 보고 있는 학생으로 센다. 세지 못해도 답하는 데는 지장이 없다.
  // 연결이 끊겨 세지 못했으면 이어진 뒤에 다시 알린다.
  const waiting = connected && live.open && saved === null;
  useEffect(() => {
    if (waiting) backend.markPresent(room.code, live.questionId).catch(() => {});
  }, [waiting, room.code, live.questionId]);

  // 다시 받기 시작하면 늦었다는 안내를 지운다.
  useEffect(() => {
    if (live.open) setError(null);
  }, [live.open]);

  const submitted = saved !== undefined && saved !== null;
  // 마감 뒤에는 고르기만 하고 내지 않은 답이 낸 답처럼 보이지 않게 한다.
  const selected = live.open ? (draft ?? saved ?? null) : (saved ?? null);
  // 주관식은 앞뒤 공백을 뺀 글자를 보낸다.
  const value = typeof draft === 'string' ? draft.trim() : draft;
  const changed = value !== null && value !== '' && value !== saved;
  const disabled = !live.open || sending || saved === undefined;

  function pick(next: AnswerValue) {
    setDraft(next);
    setError(null);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!changed || value === null || sending) return;
    setSending(true);
    setError(null);
    try {
      await backend.submitAnswer(room.code, live.questionId, value);
      setDraft(null);
    } catch (reason) {
      setError(
        reason instanceof AnswerClosedError
          ? '마감된 뒤에 도착해 저장되지 않았습니다.'
          : '저장하지 못했습니다. 다시 눌러 주세요.',
      );
    } finally {
      setSending(false);
    }
  }

  const right = !live.open && live.answer !== null && saved === live.answer;

  function status() {
    if (sending && (!connected || slow)) return '연결되면 저절로 보냅니다. 이 화면을 닫지 마세요.';
    if (!live.open && live.answer !== null) {
      if (right) return '정답입니다.';
      return `정답은 ${live.answer + 1}번입니다.`;
    }
    if (error) return error;
    if (!live.open) return submitted ? '표시된 답으로 제출되었습니다.' : '제출한 답이 없습니다.';
    if (submitted && !changed) return '제출되었습니다. 마감 전까지 바꿀 수 있습니다.';
    if (submitted) return '아직 바뀌지 않았습니다. 아래 버튼을 눌러 주세요.';
    if (value !== null && value !== '') return '아래 버튼을 눌러야 제출됩니다.';
    return live.type === 'short' ? '답을 쓰세요.' : '답을 하나 고르세요.';
  }

  function input() {
    if (live.type === 'short') {
      return (
        <div className="mt-7">
          <input
            aria-label="내 답"
            value={typeof selected === 'string' ? selected : ''}
            onChange={(event) => pick(event.target.value)}
            maxLength={40}
            disabled={disabled}
            autoComplete="off"
            enterKeyHint="send"
            placeholder="짧게 쓰세요 (40자까지)"
            className="h-16 w-full rounded-2xl border-2 border-line bg-surface px-4 text-xl font-semibold placeholder:font-normal placeholder:text-ink-soft focus:border-accent focus:outline-none disabled:text-ink-soft"
          />
          <p className="mt-3 text-base text-ink-soft">
            답은 교실 화면에 보일 수 있습니다. 이름이나 연락처는 쓰지 마세요.
          </p>
        </div>
      );
    }
    if (live.type === 'scale') {
      return (
        <div className="mt-7">
          <div role="radiogroup" aria-label="점수" className="grid grid-cols-5 gap-2">
            {[1, 2, 3, 4, 5].map((score) => (
              <button
                key={score}
                type="button"
                role="radio"
                aria-checked={selected === score}
                disabled={disabled}
                onClick={() => pick(score)}
                className={`h-16 rounded-2xl border-2 text-2xl font-bold tabular-nums ${
                  selected === score ? 'border-accent bg-accent text-white' : 'border-line bg-surface'
                }`}
              >
                {score}
              </button>
            ))}
          </div>
          <p className="mt-2 flex justify-between gap-4 text-base font-semibold text-ink-soft">
            <span>1 {live.options[0]}</span>
            <span className="text-right">5 {live.options[1]}</span>
          </p>
        </div>
      );
    }
    return (
      <div role="radiogroup" aria-label="보기" className="mt-7 grid gap-3">
        {live.options.map((option, index) => {
          const active = selected === index;
          return (
            <button
              key={index}
              type="button"
              role="radio"
              aria-checked={active}
              disabled={disabled}
              onClick={() => pick(index)}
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
              <span className="min-w-0">
                {option}
                {!live.open && index === live.answer && <CorrectBadge />}
              </span>
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <main className="mx-auto min-h-dvh max-w-md">
      <form onSubmit={(event) => void submit(event)} className="flex min-h-dvh flex-col">
      <div className="flex-1 px-5 pt-5 pb-8">
        <AppName />
        <p className="mt-4 text-base font-semibold text-ink-soft">
          {room.title} · {room.code}번 방
        </p>
        <h1 className="mt-2 text-[1.75rem] leading-snug font-bold">{live.text}</h1>

        {input()}
        <p className="mt-6 text-sm text-ink-soft">참여 표시와 낸 답은 선생님이 삭제할 때까지 보관됩니다.</p>
      </div>

      <div className="sticky bottom-0 border-t border-line bg-surface px-5 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        {!live.open && <p className="text-xl font-bold">답변이 마감되었습니다</p>}
        <p
          role="status"
          className={`font-semibold ${live.answer === null ? 'text-base' : 'text-lg'} ${
            error
              ? 'text-danger'
              : right || (live.open && submitted && !changed)
                ? 'text-open'
                : 'text-ink-soft'
          }`}
        >
          {status()}
        </p>
        {live.open && (
          <button
            type="submit"
            disabled={!changed || sending}
            className={`mt-3 h-16 w-full rounded-2xl bg-accent text-xl font-bold text-white transition-colors active:bg-accent-deep ${
              submitted && !changed
                ? 'disabled:bg-open-wash disabled:text-open'
                : 'disabled:bg-track disabled:text-ink-soft'
            }`}
          >
            {sending
              ? '보내는 중'
              : submitted
                ? changed
                  ? '이 답으로 바꾸기'
                  : (
                    <>
                      <span aria-hidden>✓ </span>제출됨
                    </>
                  )
                : '제출하기'}
          </button>
        )}
      </div>
      </form>
    </main>
  );
}

import { useEffect, useState, type FormEvent } from 'react';
import { AnswerClosedError, backend, type AnswerValue, type LiveQuestion, type Room } from '../data';
import { useMyAnswer } from '../data/hooks';
import { AppName } from '../ui/AppName';
import { CorrectBadge } from '../ui/CorrectBadge';
import { TimeBar } from '../ui/TimeBar';
import { TimeText } from '../ui/TimeText';
import { useLasting } from '../ui/useLasting';
import { LangSwitch } from '../ui/LangSwitch';
import { t } from '../i18n';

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
  // 다시 투표할 때는 처음 낸 답을 옆에 표시해 준다.
  const first = useMyAnswer(room.code, live.baseId);
  const before = live.round === 2 ? first : null;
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
  // 한 번만 낼 수 있으면 낸 뒤로는 바꾸지 못한다.
  const locked = live.once && submitted;
  const disabled = !live.open || sending || saved === undefined || locked;

  function pick(next: AnswerValue) {
    setDraft(next);
    setError(null);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!changed || value === null || sending || locked) return;
    setSending(true);
    setError(null);
    try {
      await backend.submitAnswer(room.code, live.questionId, value);
      setDraft(null);
    } catch (reason) {
      setError(
        reason instanceof AnswerClosedError
          ? t('마감된 뒤에 도착해 저장되지 않았습니다.')
          : t('저장하지 못했습니다. 다시 눌러 주세요.'),
      );
    } finally {
      setSending(false);
    }
  }

  const right = !live.open && live.answer !== null && saved === live.answer;

  function status() {
    if (sending && (!connected || slow)) return t('연결되면 저절로 보냅니다. 이 화면을 닫지 마세요.');
    if (!live.open && live.answer !== null) {
      if (right) return t('정답입니다.');
      return t('정답은 {1}번입니다.', live.answer + 1);
    }
    if (error) return error;
    if (!live.open) return submitted ? t('표시된 답으로 제출되었습니다.') : t('제출한 답이 없습니다.');
    if (locked) return t('제출되었습니다. 한 번 낸 답은 바꿀 수 없습니다.');
    if (submitted && !changed) return t('제출되었습니다. 마감 전까지 바꿀 수 있습니다.');
    if (submitted) return t('아직 바뀌지 않았습니다. 아래 버튼을 눌러 주세요.');
    if (value !== null && value !== '') return t('아래 버튼을 눌러야 제출됩니다.');
    return live.type === 'short' ? t('답을 쓰세요.') : t('답을 하나 고르세요.');
  }

  function input() {
    if (live.type === 'short') {
      return (
        <div className="mt-5 min-[700px]:mt-0">
          <input
            aria-label={t('내 답')}
            value={typeof selected === 'string' ? selected : ''}
            onChange={(event) => pick(event.target.value)}
            maxLength={40}
            disabled={disabled}
            autoComplete="off"
            enterKeyHint="send"
            placeholder={t('짧게 쓰세요 (40자까지)')}
            className="h-16 w-full rounded-2xl border-2 border-line bg-surface px-4 text-xl font-semibold placeholder:font-normal placeholder:text-ink-soft focus:border-accent focus:outline-none disabled:text-ink-soft"
          />
          <p className="mt-3 text-base text-ink-soft">{t('답은 교실 화면에 보일 수 있습니다. 이름이나 연락처는 쓰지 마세요.')}</p>
        </div>
      );
    }
    if (live.type === 'scale') {
      return (
        <div className="mt-5 min-[700px]:mt-0">
          <div role="radiogroup" aria-label={t('점수')} className="grid grid-cols-5 gap-2">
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
                {score === before && <span className="block text-xs leading-none font-semibold">{t('처음')}</span>}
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
      <div role="radiogroup" aria-label={t('보기')} className="mt-5 grid gap-3 min-[700px]:mt-0">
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
                {option}{' '}
                {index === before && (
                  <span className="ml-2 text-base font-semibold whitespace-nowrap text-ink-soft">{t('처음 낸 답')}</span>
                )}
                {!live.open && index === live.answer && <CorrectBadge />}
              </span>
            </button>
          );
        })}
      </div>
    );
  }

  const once = live.once && live.open;
  return (
    <main className="min-h-dvh">
      <form
        onSubmit={(event) => void submit(event)}
        className="mx-auto flex min-h-dvh max-w-md flex-col min-[700px]:max-w-none"
      >
        <header className="flex flex-wrap items-center justify-between gap-x-4 px-5 pt-4 min-[700px]:border-b min-[700px]:border-line min-[700px]:bg-surface min-[700px]:px-8 min-[700px]:py-3">
          <AppName />
          <LangSwitch className="min-[700px]:order-last" />
          <p className="min-w-0 text-base font-semibold text-ink-soft max-[699px]:w-full min-[700px]:ml-auto">{t('{1} · {2}번 방', room.title, room.code)}</p>
        </header>
        {/* 넓은 화면과 눕힌 휴대폰에서는 왼쪽에 문제, 오른쪽에 답을 둔다. */}
        <div className="flex flex-1 flex-col min-[700px]:mx-auto min-[700px]:grid min-[700px]:w-full min-[700px]:max-w-6xl min-[700px]:grid-cols-2 min-[700px]:items-center min-[700px]:gap-x-12 min-[700px]:px-8">
          <section className="px-5 pt-4 min-[700px]:sticky min-[700px]:top-0 min-[700px]:self-start min-[700px]:px-0 min-[700px]:py-6 min-[700px]:tall:self-center">
            {live.open && live.timer && (
              <div className="mb-4">
                <p className="flex items-baseline justify-between gap-3 text-lg font-semibold text-ink-soft min-[700px]:justify-start">
                  <span>{t('남은 시간')}</span>
                  <TimeText timer={live.timer} className="text-3xl min-[700px]:text-5xl" />
                </p>
                <TimeBar timer={live.timer} className="mt-1" />
              </div>
            )}
            {live.round === 2 && live.open && (
              <p className="mb-3 rounded-xl bg-accent-wash px-4 py-3 text-lg leading-snug font-semibold text-accent-deep">{t('두 번째 투표입니다. 이야기를 나눈 뒤 다시 골라 주세요.')}</p>
            )}
            <h1 className="text-[1.75rem] leading-snug font-bold lg:text-4xl lg:leading-snug">{live.text}</h1>
            {once && !submitted && (
              <p className="mt-3 text-lg font-semibold text-ink-soft">{t('답은 한 번만 낼 수 있습니다.')}</p>
            )}
          </section>
          <div className="flex min-w-0 flex-1 flex-col min-[700px]:block min-[700px]:py-6">
            <div className="flex-1 px-5 pb-8 min-[700px]:px-0 min-[700px]:pb-4">
              {input()}
              {typeof before === 'string' && (
                <p className="mt-3 text-lg text-ink-soft">{t('처음 낸 답: {1}', before)}</p>
              )}
              <p className="mt-5 text-sm text-ink-soft">{t('참여 표시와 낸 답은 선생님이 삭제할 때까지 보관됩니다.')}</p>
            </div>
            <div className="sticky bottom-0 border-t border-line bg-surface px-5 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] min-[700px]:rounded-2xl min-[700px]:border min-[700px]:pb-4 min-[700px]:tall:bottom-4">
        {!live.open && <p className="text-xl font-bold">{t('답변이 마감되었습니다')}</p>}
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
            disabled={!changed || sending || locked}
            className={`mt-3 h-16 w-full rounded-2xl bg-accent text-xl font-bold text-white transition-colors active:bg-accent-deep ${
              submitted && !changed
                ? 'disabled:bg-open-wash disabled:text-open'
                : 'disabled:bg-track disabled:text-ink-soft'
            }`}
          >
            {sending
              ? t('보내는 중')
              : submitted
                ? changed
                  ? t('이 답으로 바꾸기')
                  : (
                    <>
                      <span aria-hidden>✓ </span>{t('제출됨')}</>
                  )
                : t('제출하기')}
          </button>
        )}
            </div>
          </div>
        </div>
      </form>
    </main>
  );
}

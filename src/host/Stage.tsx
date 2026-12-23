import { useState, type ReactNode } from 'react';
import type { LiveQuestion, Room } from '../data';
import { useAnswers, useQuestions, useRoomBackend } from '../data/hooks';
import { RoomCode } from '../ui/RoomCode';
import { Brand } from './Brand';
import { PRIMARY, SECONDARY } from './buttons';
import { ChoiceResult } from './ChoiceResult';
import { Dialog } from './Dialog';
import { JoinQr } from './JoinQr';
import { PieResult } from './PieResult';
import { ScaleResult } from './ScaleResult';
import { ShortResult } from './ShortResult';
import { tallyChoices } from './tally';
import { useAction } from './useAction';
import { useChoiceView } from './useChoiceView';
import { ViewSwitch } from './ViewSwitch';

const CHOICE_VIEWS = [
  { value: 'bar', label: '막대' },
  { value: 'pie', label: '원' },
] as const;

/** 문제를 진행하는 공유 화면 */
export function Stage({
  room,
  live,
  note,
}: {
  room: Room;
  live: LiveQuestion;
  /** 버튼 옆 빈자리에 보일 안내. 화면 높이를 바꾸지 않게 두 줄까지만 쓴다. */
  note?: ReactNode;
}) {
  const backend = useRoomBackend();
  const { values, failed } = useAnswers(room.code, live.questionId);
  const { busy, error, run } = useAction();
  const [view, setView] = useChoiceView();
  const [showQr, setShowQr] = useState(false);
  const { questions } = useQuestions(room.code);
  // 지금 문제 뒤에서 아직 내지 않은 첫 문제
  const at = questions?.findIndex((question) => question.id === live.questionId) ?? -1;
  const nextIndex = questions?.findIndex((question, i) => i > at && !question.asked) ?? -1;
  const next = questions?.[nextIndex];
  const correct = questions?.[at]?.answer ?? null;
  const rows = live.type === 'choice' ? tallyChoices(live.options, values) : [];
  const problem = failed ? '응답을 받지 못하고 있습니다. 화면을 새로고침해 주세요.' : error;
  const change = (next: Partial<Pick<LiveQuestion, 'open' | 'showResult' | 'answer'>>) =>
    void run(() => backend.updateLive(room.code, next));

  function result() {
    if (live.type === 'scale') {
      return <ScaleResult ends={live.options} values={values} showResult={live.showResult} />;
    }
    if (live.type === 'short') {
      return live.showResult ? (
        <ShortResult code={room.code} questionId={live.questionId} values={values} />
      ) : (
        <p className="m-auto text-center text-3xl font-semibold text-ink-soft">
          결과 보이기를 누르면 학생들의 답이 나타납니다.
        </p>
      );
    }
    return live.showResult && view === 'pie' ? (
      <PieResult rows={rows} correct={live.answer} />
    ) : (
      <ChoiceResult rows={rows} showResult={live.showResult} correct={live.answer} />
    );
  }

  return (
    <main className="flex min-h-dvh flex-col">
      <header className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3 border-b border-line bg-surface px-[clamp(1.25rem,4vw,4rem)] py-4">
        <div className="flex flex-wrap items-center gap-x-4">
          <Brand />
          <span className="text-2xl font-semibold">방 번호</span>
          <RoomCode code={room.code} size="small" />
          <button
            type="button"
            className="min-h-12 text-xl font-semibold text-accent-deep underline underline-offset-4"
            onClick={() => setShowQr(true)}
          >
            QR 보기
          </button>
        </div>
        <div className="flex items-center gap-8 text-2xl font-semibold">
          <span className={live.open ? 'text-open' : 'text-ink-soft'}>
            <span
              aria-hidden
              className={`mr-3 inline-block size-4 rounded-full ${live.open ? 'bg-open' : 'border-2 border-ink-soft'}`}
            />
            {live.open ? '답변 받는 중' : '마감'}
          </span>
          <span>
            응답{' '}
            <strong data-testid="answer-count" className="text-4xl tabular-nums">
              {values.length}
            </strong>
            명
          </span>
        </div>
      </header>

      <section className="flex flex-1 flex-col px-[clamp(1.25rem,4vw,4rem)] py-[clamp(1.5rem,4vh,3rem)]">
        <div className="mb-8 flex flex-wrap items-start justify-between gap-x-8 gap-y-4">
          <h1 className="min-w-0 flex-1 basis-80 text-3xl leading-tight sm:text-[clamp(2.5rem,4vw,4.5rem)] font-bold text-balance">
            {live.text}
          </h1>
          {live.showResult && live.type === 'choice' && (
            <ViewSwitch label="차트 모양" options={CHOICE_VIEWS} value={view} onChange={setView} />
          )}
        </div>
        {result()}
      </section>

      <footer className="border-t border-line bg-surface px-[clamp(1.25rem,4vw,4rem)] py-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {note}
          <p role="alert" className="text-xl font-semibold text-danger empty:hidden">
            {problem}
          </p>
          <div className="ml-auto flex flex-wrap gap-3">
            <button
              type="button"
              className={SECONDARY}
              disabled={busy}
              onClick={() => change({ showResult: !live.showResult })}
            >
              {live.showResult ? '결과 숨기기' : '결과 보이기'}
            </button>
            {live.open ? (
              <button
                type="button"
                className={PRIMARY}
                disabled={busy}
                onClick={() => change({ open: false })}
              >
                답변 마감
              </button>
            ) : (
              <>
                {/* 답을 받는 동안 공개하면 보고 고칠 수 있으므로 마감한 뒤에만 보인다. */}
                {correct !== null && (
                  <button
                    type="button"
                    className={SECONDARY}
                    disabled={busy}
                    onClick={() => change({ answer: live.answer === null ? correct : null })}
                  >
                    {live.answer === null ? '정답 보이기' : '정답 숨기기'}
                  </button>
                )}
                <button
                  type="button"
                  className={SECONDARY}
                  disabled={busy}
                  onClick={() => change({ open: true, answer: null })}
                >
                  다시 받기
                </button>
                <button
                  type="button"
                  className={next ? SECONDARY : PRIMARY}
                  disabled={busy}
                  onClick={() => void run(() => backend.endQuestion(room.code))}
                >
                  문제 끝내기
                </button>
                {next && (
                  <button
                    type="button"
                    className={PRIMARY}
                    disabled={busy}
                    onClick={() => void run(() => backend.startQuestion(room.code, next))}
                  >
                    다음 문제 ({nextIndex + 1}번)
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </footer>

      {showQr && (
        <Dialog label="입장 QR 코드" onClose={() => setShowQr(false)} className="max-w-fit">
          <div className="flex flex-col items-center gap-4">
            <JoinQr code={room.code} className="w-[min(70dvh,75vw)]" />
            <RoomCode code={room.code} size="small" />
            <button type="button" className={SECONDARY} onClick={() => setShowQr(false)}>
              닫기
            </button>
          </div>
        </Dialog>
      )}
    </main>
  );
}

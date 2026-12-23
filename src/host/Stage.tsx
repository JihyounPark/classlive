import type { ReactNode } from 'react';
import type { LiveQuestion, Room } from '../data';
import { useAnswers, useQuestions, useRoomBackend } from '../data/hooks';
import { Brand } from './Brand';
import { PRIMARY, SECONDARY } from './buttons';
import { openClassroom } from './open-classroom';
import { QuestionBoard } from './QuestionBoard';
import { QuestionHeader } from './QuestionHeader';
import { readScreenStats } from './useScreenStats';
import { useAction } from './useAction';

/** 문제를 진행하는 교수 화면. 답을 받는 동안에도 통계를 늘 보여 준다. */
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
  const { values, present, failed } = useAnswers(room.code, live.questionId);
  const { busy, error, run } = useAction();
  const { questions } = useQuestions(room.code);
  // 지금 문제 뒤에서 아직 내지 않은 첫 문제
  const at = questions?.findIndex((question) => question.id === live.questionId) ?? -1;
  const nextIndex = questions?.findIndex((question, i) => i > at && !question.asked) ?? -1;
  const next = questions?.[nextIndex];
  const correct = questions?.[at]?.answer ?? null;
  const problem = failed ? '응답을 받지 못하고 있습니다. 화면을 새로고침해 주세요.' : error;
  const change = (next: Partial<Pick<LiveQuestion, 'open' | 'showResult' | 'answer'>>) =>
    void run(() => backend.updateLive(room.code, next));

  return (
    <main className="flex min-h-dvh flex-col">
      <QuestionHeader
        code={room.code}
        open={live.open}
        answered={values.length}
        present={present}
        brand={<Brand />}
      >
        <button
          type="button"
          className="min-h-12 text-xl font-semibold text-accent-deep underline underline-offset-4"
          onClick={() => openClassroom(room.code)}
        >
          강의실 화면
        </button>
      </QuestionHeader>
      <QuestionBoard code={room.code} live={live} values={values} showResult readOnly={false} />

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
              {live.showResult ? '강의실에 결과 숨기기' : '강의실에 결과 보이기'}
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
                    onClick={() => void run(() => backend.startQuestion(room.code, next, readScreenStats()))}
                  >
                    다음 문제 ({nextIndex + 1}번)
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </footer>
    </main>
  );
}

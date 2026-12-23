import { useEffect, type ReactNode } from 'react';
import type { LiveQuestion, Room } from '../data';
import { useAnswers, useQuestions, useRoomBackend } from '../data/hooks';
import { Brand } from './Brand';
import { PRIMARY, SECONDARY } from './buttons';
import { ClassroomButton } from './ClassroomButton';
import { QuestionBoard } from './QuestionBoard';
import { QuestionHeader } from './QuestionHeader';
import { readScreenStats } from './useScreenStats';
import { useAction } from './useAction';

/** 휴대폰에서 두 칸으로 나란히 놓이는 크기 */
const COMPACT = 'max-sm:min-h-12 max-sm:px-2 max-sm:text-base';

/** 문제를 진행하는 교수 화면. 답을 받는 동안에도 통계를 늘 보여 준다. */
export function Stage({
  room,
  live,
  practice = false,
  note,
  onComplete,
}: {
  room: Room;
  live: LiveQuestion;
  practice?: boolean;
  /** 버튼 옆 빈자리에 보일 안내. 화면 높이를 바꾸지 않게 두 줄까지만 쓴다. */
  note?: ReactNode;
  /** 마지막 문제까지 끝내면 결과를 모아 보는 화면으로 간다. */
  onComplete: () => void;
}) {
  const backend = useRoomBackend();
  const { values, present, failed } = useAnswers(room.code, live.questionId);
  const { busy, error, run } = useAction();
  // 아래쪽 버튼으로 시작했어도 문제와 통계가 있는 맨 위부터 보인다.
  // 새 브라우저의 scrollTo는 Promise를 돌려주므로, 정리 함수로 넘어가지 않게 값을 버린다.
  useEffect(() => void scrollTo(0, 0), []);
  const { questions } = useQuestions(room.code);
  // 지금 문제 뒤에서 아직 내지 않은 첫 문제
  const at = questions?.findIndex((question) => question.id === live.questionId) ?? -1;
  const nextIndex = questions?.findIndex((question, i) => i > at && !question.asked) ?? -1;
  const next = questions?.[nextIndex];
  // 한 문제만 냈으면 모아 볼 것이 없다.
  const complete = !next && (questions?.filter((question) => question.asked).length ?? 0) > 1;
  const correct = questions?.[at]?.answer ?? null;
  const problem = failed ? '응답을 받지 못하고 있습니다. 화면을 새로고침해 주세요.' : error;
  const finish = () =>
    void run(() => {
      const ending = backend.endQuestion(room.code);
      if (complete) onComplete();
      return ending;
    });
  const change = (next: Partial<Pick<LiveQuestion, 'open' | 'showResult' | 'answer'>>) =>
    void run(() => backend.updateLive(room.code, next));

  return (
    <main className="flex min-h-dvh flex-col">
      <QuestionHeader
        code={room.code}
        open={live.open}
        answered={values.length}
        present={present}
        brand={<Brand compact />}
      >
        <ClassroomButton
          room={room}
          live={live}
          practice={practice}
          className="min-h-12 text-lg font-semibold text-accent-deep underline underline-offset-4 sm:text-xl"
        >
          강의실 화면
        </ClassroomButton>
      </QuestionHeader>
      <QuestionBoard code={room.code} live={live} values={values} showResult readOnly={false} />

      {/* 휴대폰에서는 통계를 내려 보는 동안에도 버튼이 손에 닿게 아래에 붙여 둔다. */}
      <footer className="tall:sticky tall:bottom-0 border-t border-line bg-surface px-[clamp(1.25rem,4vw,4rem)] py-3 sm:py-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {note}
          <p role="alert" className="text-xl font-semibold text-danger empty:hidden">
            {problem}
          </p>
          <div className="stage-actions w-full sm:ml-auto sm:flex sm:w-auto sm:flex-wrap sm:gap-3">
            <button
              type="button"
              className={`${SECONDARY} ${COMPACT}`}
              disabled={busy}
              onClick={() => change({ showResult: !live.showResult })}
            >
              {live.showResult ? '강의실에 결과 숨기기' : '강의실에 결과 보이기'}
            </button>
            {live.open ? (
              <button
                type="button"
                className={`${PRIMARY} ${COMPACT}`}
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
                    className={`${SECONDARY} ${COMPACT}`}
                    disabled={busy}
                    onClick={() => change({ answer: live.answer === null ? correct : null })}
                  >
                    {live.answer === null ? '정답 보이기' : '정답 숨기기'}
                  </button>
                )}
                <button
                  type="button"
                  className={`${SECONDARY} ${COMPACT}`}
                  disabled={busy}
                  onClick={() => change({ open: true, answer: null })}
                >
                  다시 받기
                </button>
                <button
                  type="button"
                  className={`${next ? SECONDARY : PRIMARY} ${COMPACT}`}
                  disabled={busy}
                  onClick={finish}
                >
                  {complete ? '그룹 완료' : '문제 끝내기'}
                </button>
                {next && (
                  <button
                    type="button"
                    className={`${PRIMARY} ${COMPACT}`}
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

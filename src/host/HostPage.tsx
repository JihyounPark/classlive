import { MotionConfig } from 'motion/react';
import { useEffect } from 'react';
import { backend, type LiveQuestion, type Question, type Room } from '../data';
import { DEMO_CODE } from '../data/demo/sample';
import { startVirtualStudents } from '../data/demo/virtual-students';
import { useAnswers, useQuestions, useRoom } from '../data/hooks';
import { Message } from '../ui/Message';
import { RoomCode } from '../ui/RoomCode';
import { ChoiceResult } from './ChoiceResult';
import { tallyChoices } from './tally';

const BUTTON = 'min-h-14 rounded-xl px-7 text-xl font-bold transition-colors';
const PRIMARY = `${BUTTON} bg-accent text-white hover:bg-accent-deep`;
const SECONDARY = `${BUTTON} border-2 border-line bg-surface hover:bg-accent-wash`;

export default function HostPage() {
  const state = useRoom(DEMO_CODE);
  const questions = useQuestions(DEMO_CODE);
  useEffect(() => startVirtualStudents(), []);

  if (state.status !== 'ready' || !questions) return <Message title="불러오는 중" />;

  return (
    <MotionConfig reducedMotion="user">
      {state.room.live ? (
        <Stage
          key={state.room.live.questionId}
          room={state.room}
          live={state.room.live}
          questions={questions}
        />
      ) : (
        <Lobby room={state.room} questions={questions} />
      )}
    </MotionConfig>
  );
}

/** 학생들이 입장하는 동안 띄워 두는 화면 */
function Lobby({ room, questions }: { room: Room; questions: Question[] }) {
  const first = questions[0];
  const address = `${location.host}${location.pathname}`.replace(/\/$/, '');
  return (
    <main className="flex min-h-dvh flex-col px-[clamp(1.25rem,4vw,4rem)] py-8">
      <p className="text-2xl font-bold">{room.title}</p>
      <div className="my-auto flex flex-col items-center gap-8 py-8 text-center">
        <h1 className="text-[clamp(1.75rem,3.4vw,3.25rem)] leading-snug font-bold">
          휴대폰으로 접속해 방 번호를 입력하세요
        </h1>
        <RoomCode code={room.code} size="large" />
        <p className="text-[clamp(1.5rem,2.4vw,2.25rem)] font-semibold break-all text-accent-deep">
          {address}
        </p>
        {first && (
          <button
            type="button"
            className={PRIMARY}
            onClick={() => void backend.startQuestion(room.code, first)}
          >
            첫 문제 시작
          </button>
        )}
      </div>
      <DemoNote />
    </main>
  );
}

function Stage({
  room,
  live,
  questions,
}: {
  room: Room;
  live: LiveQuestion;
  questions: Question[];
}) {
  const answers = useAnswers(room.code, live.questionId);
  const position = questions.findIndex((question) => question.id === live.questionId);
  const next = questions[position + 1];

  return (
    <main className="flex min-h-dvh flex-col">
      <header className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3 border-b border-line bg-surface px-[clamp(1.25rem,4vw,4rem)] py-4">
        <div className="flex items-center gap-4">
          <span className="text-2xl font-semibold">방 번호</span>
          <RoomCode code={room.code} size="small" />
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
            응답 <strong className="text-4xl tabular-nums">{answers.length}</strong>명
          </span>
        </div>
      </header>

      <section className="flex flex-1 flex-col px-[clamp(1.25rem,4vw,4rem)] py-[clamp(1.5rem,4vh,3rem)]">
        <h1 className="mb-8 text-3xl leading-tight sm:text-[clamp(2.5rem,4vw,4.5rem)] font-bold text-balance">
          {live.text}
        </h1>
        <ChoiceResult rows={tallyChoices(live.options, answers)} showResult={live.showResult} />
      </section>

      <footer className="border-t border-line bg-surface px-[clamp(1.25rem,4vw,4rem)] py-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-xl font-semibold text-ink-soft tabular-nums">
            문제 {position + 1} / {questions.length}
          </span>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              className={SECONDARY}
              onClick={() =>
                void backend.updateLive(room.code, { showResult: !live.showResult })
              }
            >
              {live.showResult ? '결과 숨기기' : '결과 보이기'}
            </button>
            {live.open ? (
              <button
                type="button"
                className={PRIMARY}
                onClick={() => void backend.updateLive(room.code, { open: false })}
              >
                답변 마감
              </button>
            ) : (
              <>
                <button
                  type="button"
                  className={SECONDARY}
                  onClick={() => void backend.updateLive(room.code, { open: true })}
                >
                  다시 받기
                </button>
                {next ? (
                  <button
                    type="button"
                    className={PRIMARY}
                    onClick={() => void backend.startQuestion(room.code, next)}
                  >
                    다음 문제 시작
                  </button>
                ) : (
                  <button
                    type="button"
                    className={PRIMARY}
                    onClick={() => void backend.resetRoom(room.code)}
                  >
                    처음부터 다시 연습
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

function DemoNote() {
  return (
    <p className="text-center text-lg text-ink-soft">
      연습용 화면입니다. 문제를 시작하면 가상 학생 28명이 답합니다. 같은 브라우저에서{' '}
      <a
        href={`#/r/${DEMO_CODE}`}
        target="_blank"
        rel="noreferrer"
        className="font-semibold text-accent-deep underline underline-offset-4"
      >
        학생 화면을 새 탭으로 열면
      </a>{' '}
      직접 답할 수 있습니다.
    </p>
  );
}

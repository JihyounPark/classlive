import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import type { Room, SavedQuestion } from '../data';
import { RoomBackendContext, useQuestions } from '../data/hooks';
import { PRIMARY, SECONDARY } from '../host/buttons';
import { GroupResults } from '../host/GroupResults';
import { ScreenSetup } from '../host/ScreenSetup';
import { Stage } from '../host/Stage';
import { readScreenStats } from '../host/useScreenStats';
import { Message } from '../ui/Message';
import { shortAnswers } from './answers';
import { castPractice } from './mirror';
import { createSimulation, STUDENTS, type Simulation } from './simulation';

/** 가상 학생 50명과 방의 문제를 미리 진행해 본다. 저장하는 것은 없다. */
export function PracticePage({ room }: { room: Room }) {
  const { questions, failed } = useQuestions(room.code);
  if (failed) return <Message title="문제를 읽지 못했습니다. 화면을 새로고침해 주세요." />;
  if (!questions) return <Message title="불러오는 중" />;
  return <Practice room={room} questions={questions} />;
}

function Practice({ room, questions }: { room: Room; questions: SavedQuestion[] }) {
  const [round, setRound] = useState(0);
  const [simulation, setSimulation] = useState<Simulation | null>(null);
  // 연습을 시작한 순간의 문제로 끝까지 진행한다.
  const [saved] = useState(questions);
  useEffect(() => {
    const next = createSimulation(room, saved);
    setSimulation(next);
    const endCast = castPractice(room.code, next);
    return () => {
      endCast();
      next.stop();
    };
    // 방 정보가 새로 와도 진행 중인 연습을 끊지 않는다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [saved, round]);

  if (!simulation) return null;
  return (
    <RoomBackendContext value={simulation}>
      <Running
        key={round}
        code={room.code}
        simulation={simulation}
        onRestart={() => setRound(round + 1)}
      />
    </RoomBackendContext>
  );
}

function Running({
  code,
  simulation,
  onRestart,
}: {
  code: string;
  simulation: Simulation;
  onRestart: () => void;
}) {
  const [room, setRoom] = useState<Room | null>(null);
  const [joined, setJoined] = useState(0);
  const [results, setResults] = useState(false);
  const { questions } = useQuestions(code);
  useEffect(
    () => simulation.watchOwnRoom(code, (state) => state.status === 'ready' && setRoom(state.room)),
    [simulation, code],
  );
  useEffect(() => simulation.watchJoined(code, setJoined, () => {}), [simulation]);
  if (!room || !questions) return null;

  const { live } = room;
  const index = questions.findIndex((question) => !question.asked);
  const next = questions[index];
  const current = questions.find((question) => question.id === live?.questionId);
  const generic = current?.type === 'short' && !shortAnswers(current).fits;

  const leave = (
    <Link
      to={`/host/${code}`}
      className="font-bold text-accent-deep underline underline-offset-4"
    >
      연습 끝내기
    </Link>
  );

  if (results && (!live || live.review)) {
    return (
      <GroupResults room={room} live={live} practice={leave} onLeave={() => setResults(false)} />
    );
  }
  if (live) {
    return (
      <Stage
        key={live.questionId}
        room={room}
        live={live}
        practice
        onComplete={() => setResults(true)}
        note={
          <div className="flex flex-wrap gap-x-4 text-base leading-7 sm:block">
            <p className="font-bold">연습 중 · 가상 학생 {joined}명</p>
            <p>
              {generic && <span className="mr-3 text-ink-soft">예상 답이 없어 일반적인 답이 나옵니다</span>}
              {leave}
            </p>
          </div>
        }
      />
    );
  }
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-5 px-6 text-center">
      <h1 className="text-3xl font-bold">
        {next ? (index === 0 ? '아직 투표 전입니다' : '다음 문제를 연습할 차례입니다') : '모든 문제를 연습했습니다'}
      </h1>
      <p className="text-2xl font-semibold text-ink-soft tabular-nums">
        가상 학생 {STUDENTS}명 중 <span data-testid="joined">{joined}</span>명 입장
      </p>
      {next && (
        <p className="max-w-xl text-xl font-semibold">
          아래 버튼을 누르면 학생들이 투표하고, 이 화면에 실시간 통계가 나타납니다.
        </p>
      )}
      <div className="flex flex-wrap justify-center gap-3">
        {next && (
          <button
            type="button"
            className={PRIMARY}
            onClick={() =>
              void simulation.startQuestion(code, next, {
                showResult: readScreenStats(),
                once: room.settings.once,
              })}
          >
            {index + 1}번 문제 시작
          </button>
        )}
        {questions.some((question) => question.asked) && (
          <button type="button" className={SECONDARY} onClick={() => setResults(true)}>
            결과 모아 보기
          </button>
        )}
        {index !== 0 && (
          <button type="button" className={next ? SECONDARY : PRIMARY} onClick={onRestart}>
            처음부터 다시
          </button>
        )}
      </div>
      <ScreenSetup room={room} />
      <p className="text-base text-ink-soft">연습한 내용은 실제 방에 저장되지 않습니다.</p>
      <p className="flex min-h-12 items-center text-lg">{leave}</p>
    </main>
  );
}

import { useEffect, useState } from 'react';
import type { LiveQuestion, Room } from '../data';
import { RoomBackendContext, useAnswers } from '../data/hooks';
import { usePracticeMirror } from '../practice/mirror';
import { JoinGuide } from './JoinGuide';
import { QuestionBoard } from './QuestionBoard';
import { QuestionHeader } from './QuestionHeader';

/**
 * 프로젝터에 띄우는 강의실 화면. 진행 버튼이 없고 교수 화면을 따라 바뀐다.
 * 같은 컴퓨터에서 연습하는 동안에는 연습을 비추고, 실제 문제가 시작되면 그것을 먼저 보여 준다.
 */
export function Classroom({ room }: { room: Room }) {
  const mirror = usePracticeMirror(room.code);
  if (room.live) return <ClassroomView room={room} live={room.live} />;
  if (mirror?.live) {
    return (
      <RoomBackendContext value={mirror.backend}>
        <ClassroomView room={room} live={mirror.live} practice />
      </RoomBackendContext>
    );
  }
  return <ClassroomView room={room} live={null} />;
}

/** 진행 중이면 문제를, 아니면 들어오는 방법을 보인다. */
export function ClassroomView({
  room,
  live,
  practice = false,
}: {
  room: Room;
  live: LiveQuestion | null;
  practice?: boolean;
}) {
  if (live) return <Asking key={live.questionId} room={room} live={live} practice={practice} />;
  return (
    <main className="flex min-h-dvh flex-col px-[clamp(1.25rem,4vw,4rem)] py-6">
      <div className="flex min-h-12 items-center justify-between gap-6">
        <p className="min-w-0 text-2xl font-bold">{room.title}</p>
        <FullScreenButton />
      </div>
      <JoinGuide code={room.code} />
    </main>
  );
}

function Asking({
  room,
  live,
  practice,
}: {
  room: Room;
  live: LiveQuestion;
  practice: boolean;
}) {
  const { values, present, failed } = useAnswers(room.code, live.questionId);
  return (
    <main className="flex min-h-dvh flex-col">
      <QuestionHeader code={room.code} open={live.open} answered={values.length} present={present}>
        {practice && <span className="text-xl font-semibold text-ink-soft">연습 중</span>}
        <FullScreenButton />
      </QuestionHeader>
      {failed && (
        <p role="alert" className="px-[clamp(1.25rem,4vw,4rem)] pt-4 text-xl font-semibold text-danger">
          응답을 받지 못하고 있습니다. 화면을 새로고침해 주세요.
        </p>
      )}
      <QuestionBoard
        code={room.code}
        live={live}
        values={values}
        showResult={live.showResult}
        readOnly
      />
    </main>
  );
}

function FullScreenButton() {
  const [full, setFull] = useState(() => document.fullscreenElement !== null);
  useEffect(() => {
    const follow = () => setFull(document.fullscreenElement !== null);
    document.addEventListener('fullscreenchange', follow);
    return () => document.removeEventListener('fullscreenchange', follow);
  }, []);
  if (full || !document.fullscreenEnabled) return null;
  return (
    <button
      type="button"
      className="min-h-12 text-xl font-semibold text-accent-deep underline underline-offset-4"
      onClick={() => void document.documentElement.requestFullscreen().catch(() => {})}
    >
      전체 화면
    </button>
  );
}

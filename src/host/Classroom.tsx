import { useEffect, useState } from 'react';
import type { LiveQuestion, Room } from '../data';
import { RoomBackendContext, useJoined, useLocalLive } from '../data/hooks';
import { usePracticeMirror } from '../practice/mirror';
import { AppName } from '../ui/AppName';
import { JoinGuide } from './JoinGuide';
import { QuestionBoard } from './QuestionBoard';
import { QuestionHeader } from './QuestionHeader';
import { useAutopilot, useProgress } from './useAutopilot';
import { useRounds } from './useRounds';
import { useStageScale } from './useStageScale';
import { useWindowSignal } from './classroom-window';
import { t } from '../i18n';

/** 교수 화면이 먼저 마감하고 넘기도록 기다리는 시간 */
const GRACE_MS = 2500;

/**
 * 프로젝터에 띄우는 강의실 화면. 진행 버튼이 없고 교수 화면을 따라 바뀐다.
 * 같은 컴퓨터에서 연습하는 동안에는 연습을 비추고, 실제 문제가 시작되면 그것을 먼저 보여 준다.
 */
export function Classroom({ room }: { room: Room }) {
  useStageScale();
  useWindowSignal(room.code);
  const mirror = usePracticeMirror(room.code);
  const mirrored = useLocalLive(mirror?.live ?? null);
  // 이 창이 교수 화면을 덮고 있으면 브라우저가 교수 화면의 시계를 늦춘다.
  useAutopilot(room.live, useProgress(room, room.live), GRACE_MS);
  if (room.live) return <ClassroomView room={room} live={room.live} />;
  if (mirror && mirrored) {
    return (
      <RoomBackendContext value={mirror.backend}>
        <ClassroomView room={{ ...room, settings: mirror.settings }} live={mirrored} practice />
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
  still = false,
}: {
  room: Room;
  live: LiveQuestion | null;
  practice?: boolean;
  /** 교수 화면의 미리 보기. 누를 것을 두지 않는다. */
  still?: boolean;
}) {
  if (live && !live.qr) {
    return <Asking key={live.questionId} room={room} live={live} practice={practice} still={still} />;
  }
  return <Joining room={room} still={still} />;
}

function Joining({ room, still }: { room: Room; still: boolean }) {
  const joined = useJoined(room.code);
  return (
    <main className="flex min-h-dvh flex-col px-[clamp(1.25rem,4vw,4rem)] py-6">
      <div className="flex min-h-12 items-center justify-between gap-6">
        <p className="flex min-w-0 flex-wrap items-center gap-x-6 text-2xl font-bold">
          <AppName />
          {room.title}
        </p>
        {!still && <FullScreenButton />}
      </div>
      <JoinGuide code={room.code} entry={room.entry} joined={joined} />
    </main>
  );
}

function Asking({
  room,
  live,
  practice,
  still,
}: {
  room: Room;
  live: LiveQuestion;
  practice: boolean;
  still: boolean;
}) {
  const { values, present, first, failed } = useRounds(room.code, live);
  return (
    <main className="flex min-h-dvh flex-col">
      <QuestionHeader
        code={room.code}
        live={live}
        answered={values.length}
        present={present}
        brand={<AppName compact />}
      >
        {practice && <span className="text-xl font-semibold text-ink-soft">{t('연습 중')}</span>}
        {!still && <FullScreenButton />}
      </QuestionHeader>
      {failed && (
        <p role="alert" className="px-[clamp(1.25rem,4vw,4rem)] pt-4 text-xl font-semibold text-danger">{t('응답을 받지 못하고 있습니다. 화면을 새로고침해 주세요.')}</p>
      )}
      <QuestionBoard
        code={room.code}
        live={live}
        values={values}
        first={first}
        showResult={live.showResult}
        readOnly
        view={room.settings.chart}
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
    >{t('전체 화면')}</button>
  );
}

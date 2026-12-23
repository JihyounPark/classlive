import { useEffect } from 'react';
import { Link, Navigate, useNavigate } from 'react-router';
import { backend, type RoomState } from '../data';
import { useOwnRoom } from '../data/hooks';
import { ConnectionNotice } from '../ui/ConnectionNotice';
import { RoomProblem } from '../ui/RoomProblem';
import { Message } from '../ui/Message';
import { Classroom } from './Classroom';
import { Editor } from './Editor';
import { GroupResults } from './GroupResults';
import { Lobby } from './Lobby';
import { PracticePage } from '../practice/PracticePage';
import { Stage } from './Stage';
import { useWakeLock } from './useWakeLock';

type View = 'room' | 'results' | 'edit' | 'practice' | 'screen';

export function HostRoom({ code, view }: { code: string; view: View }) {
  useWakeLock();
  const state = useOwnRoom(code);
  return (
    <>
      {state.status === 'ready' && <ConnectionNotice stale={state.stale} />}
      <RoomView code={code} view={view} state={state} />
    </>
  );
}

function RoomView({ code, view, state }: { code: string; view: View; state: RoomState }) {
  const navigate = useNavigate();
  const ready = state.status === 'ready';
  useEffect(() => {
    // 목록에 올리지 못해도 방은 쓸 수 있고, 다음에 열 때 다시 올린다.
    if (ready) backend.rememberRoom(code).catch(() => {});
  }, [ready, code]);

  // 문제를 진행하지 않는 동안 입장한 학생을 센다. 강의실 화면은 보기만 한다.
  const idle =
    ready && !state.stale && view !== 'screen' && !state.room.live && !state.room.lobby && state.room.entry !== 'ended';
  useEffect(() => {
    if (idle) backend.openLobby(code).catch(() => {});
  }, [idle, code]);

  if (state.status === 'loading') return <Message title="불러오는 중" />;
  if (state.status === 'offline' || state.status === 'error') {
    return <RoomProblem status={state.status} />;
  }
  if (state.status === 'missing') {
    return (
      <Message title={`${code}번 방을 열 수 없습니다`}>
        <p className="text-lg text-ink-soft">
          없는 방이거나 다른 계정으로 만든 방입니다. 번호와 로그인한 계정을 확인해 주세요.
        </p>
        <Link
          to="/host/rooms"
          className="mt-2 flex h-14 items-center rounded-2xl bg-accent px-8 text-lg font-bold text-white"
        >
          방 목록 보기
        </Link>
      </Message>
    );
  }

  const { room } = state;
  if (view === 'screen') return <Classroom room={room} />;
  const results = `/host/${code}/results`;
  if (view === 'results' && (!room.live || room.live.review)) {
    return <GroupResults room={room} live={room.live} onLeave={() => void navigate(`/host/${code}`)} />;
  }
  // 결과를 띄워 둔 채 방을 다시 열면 모아 보던 화면으로 돌아간다.
  if (room.live?.review) return <Navigate to={results} replace />;
  if (!room.live) {
    if (view === 'edit') return <Editor room={room} />;
    if (view === 'practice') return <PracticePage room={room} />;
    return <Lobby room={room} />;
  }
  // 진행 중인 문제가 있으면 편집이나 연습 대신 공유 화면으로 간다.
  // 그룹을 완료하는 순간에는 문제가 내려갈 때까지 잠깐 이 화면이 남는다.
  if (view !== 'room' && view !== 'results') return <Navigate to={`/host/${code}`} replace />;
  return (
    <Stage
      key={room.live.questionId}
      room={room}
      live={room.live}
      onComplete={() => void navigate(results)}
    />
  );
}

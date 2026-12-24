import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router';
import { backend, type RoomState } from '../data';
import { useOwnRoom } from '../data/hooks';
import { ConnectionNotice } from '../ui/ConnectionNotice';
import { RoomProblem } from '../ui/RoomProblem';
import { Message } from '../ui/Message';
import { Classroom } from './Classroom';
import { Editor } from './Editor';
import { ClosedRoom } from './ClosedRoom';
import { Panel } from './Panel';
import { PracticePage } from '../practice/PracticePage';
import { SECONDARY } from './buttons';
import { useWakeLock } from './useWakeLock';
import { TranslationNotice } from './TranslationNotice';
import { t } from '../i18n';

type View = 'room' | 'edit' | 'practice' | 'screen';

export function HostRoom({ code, view }: { code: string; view: View }) {
  useWakeLock();
  const state = useOwnRoom(code);
  return (
    <>
      {state.status === 'ready' && <ConnectionNotice stale={state.stale} />}
      {view !== 'screen' && <TranslationNotice />}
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

  /** 나가거나 끝내는 중. 다 정리될 때까지 다른 화면을 비치지 않는다. */
  const [leaving, setLeaving] = useState<{ how: 'leaveRoom' | 'endRoom'; failed: boolean } | null>(null);
  const leave = async (how: 'leaveRoom' | 'endRoom') => {
    setLeaving({ how, failed: false });
    try {
      await backend[how](code);
      navigate(`/host/previous/${code}`);
    } catch (reason) {
      console.error(reason);
      setLeaving({ how, failed: true });
    }
  };

  // 문제를 진행하지 않는 동안 입장한 학생을 센다. 강의실 화면은 보기만 한다.
  const enterable = ready && (state.room.entry === 'open' || state.room.entry === 'locked');
  const idle =
    enterable && !leaving && !state.stale && view !== 'screen' && !state.room.live && !state.room.lobby;
  useEffect(() => {
    if (idle) backend.openLobby(code).catch(() => {});
  }, [idle, code]);

  if (state.status === 'loading') return <Message title={t('불러오는 중')} />;
  if (state.status === 'offline' || state.status === 'error') {
    return <RoomProblem status={state.status} />;
  }
  if (state.status === 'missing') {
    return (
      <Message title={t('{1}번 방을 열 수 없습니다', code)}>
        <p className="text-lg text-ink-soft">{t('없는 방이거나 다른 계정으로 만든 방입니다. 번호와 로그인한 계정을 확인해 주세요.')}</p>
        <Link
          to="/host/previous"
          className="mt-2 flex h-14 items-center rounded-2xl bg-accent px-8 text-lg font-bold text-white"
        >{t('방 목록 보기')}</Link>
      </Message>
    );
  }

  const { room } = state;
  if (view === 'screen') return <Classroom room={room} />;
  if (leaving) {
    return leaving.failed ? (
      <Message title={t('방을 다 정리하지 못했습니다')}>
        <p className="text-lg text-ink-soft">{t('인터넷 연결을 확인하고 다시 눌러 주세요. 받은 답은 그대로 있습니다.')}</p>
        <button type="button" className={SECONDARY} onClick={() => void leave(leaving.how)}>{t('다시 하기')}</button>
      </Message>
    ) : (
      <Message title={t('방을 정리하는 중')} />
    );
  }
  // 답을 받는 중에는 편집이나 연습 대신 제어판으로 간다.
  if (view === 'edit') return room.live?.open ? <Navigate to={`/host/${code}`} replace /> : <Editor room={room} />;
  if (room.entry === 'left' || room.entry === 'ended') return <ClosedRoom room={room} />;
  if (view === 'practice') return room.live ? <Navigate to={`/host/${code}`} replace /> : <PracticePage room={room} />;
  return <Panel room={room} onLeave={leave} />;
}

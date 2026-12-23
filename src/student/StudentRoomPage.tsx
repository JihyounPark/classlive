import { Link, useParams } from 'react-router';
import type { RoomState } from '../data';
import { useRoom } from '../data/hooks';
import { ConnectionNotice } from '../ui/ConnectionNotice';
import { Message } from '../ui/Message';
import { RoomProblem } from '../ui/RoomProblem';
import { useOnline } from '../ui/useOnline';
import { AnswerForm } from './AnswerForm';

export function StudentRoomPage() {
  const { code = '' } = useParams();
  const state = useRoom(code);
  return (
    <>
      {state.status === 'ready' && <ConnectionNotice stale={state.stale} />}
      <StudentRoom code={code} state={state} />
    </>
  );
}

function StudentRoom({ code, state }: { code: string; state: RoomState }) {
  const online = useOnline();

  if (state.status === 'loading') return <Message title="들어가는 중" />;
  if (state.status === 'offline' || state.status === 'error') {
    return <RoomProblem status={state.status} />;
  }

  if (state.status === 'missing') {
    return (
      <Message title={`${code}번 방을 찾을 수 없습니다`}>
        <p className="text-lg text-ink-soft">교실 화면의 번호를 다시 확인해 주세요.</p>
        <Link
          to="/"
          className="mt-2 flex h-14 items-center rounded-2xl bg-accent px-8 text-lg font-bold text-white"
        >
          번호 다시 입력
        </Link>
      </Message>
    );
  }

  const { room, stale } = state;
  if (!room.live) {
    return (
      <Message title="곧 문제가 시작됩니다">
        <p className="text-lg text-ink-soft">
          {room.title}에 들어왔습니다. 이 화면을 켜 두면 문제가 저절로 나타납니다.
        </p>
        <p className="text-base text-ink-soft">
          이름은 받지 않으며, 참여 표시와 낸 답은 선생님이 삭제할 때까지 보관됩니다.
        </p>
      </Message>
    );
  }

  // 문제가 바뀌면 고르던 답을 비우고 새로 시작한다.
  return (
    <AnswerForm
      key={room.live.questionId}
      room={room}
      live={room.live}
      connected={online && !stale}
    />
  );
}

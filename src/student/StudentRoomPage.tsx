import { useEffect, useRef } from 'react';
import { Link, useParams } from 'react-router';
import { backend, type Entry, type RoomState } from '../data';
import { useRoom } from '../data/hooks';
import { ConnectionNotice } from '../ui/ConnectionNotice';
import { Message } from '../ui/Message';
import { RoomProblem } from '../ui/RoomProblem';
import { useOnline } from '../ui/useOnline';
import { AnswerForm } from './AnswerForm';
import { hasEntered, rememberEntry } from './entered';
import { LangSwitch } from '../ui/LangSwitch';
import { t } from '../i18n';

/** 입장을 마감했거나 선생님이 나간 뒤에는 먼저 들어온 휴대폰만 계속 쓴다. */
const mayEnter = (code: string, entry: Entry) =>
  entry === 'open' || ((entry === 'locked' || entry === 'left') && hasEntered(code));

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
  const room = state.status === 'ready' ? state.room : null;
  const connected = online && state.status === 'ready' && !state.stale;
  const entered = room !== null && mayEnter(code, room.entry);
  useEffect(() => {
    if (entered) rememberEntry(code);
  }, [entered, code]);

  // 답을 모두 지운 뒤에는(clearedAt) 아직 있는 학생을 다시 센다. 세지 못해도 답하는 데는 지장이 없다.
  const counting = connected && entered && room.lobby;
  const clearedAt = room?.clearedAt;
  const marked = useRef<number | undefined>(undefined);
  useEffect(() => {
    // 문제가 끝날 때마다 다시 적지 않는다.
    if (!counting || marked.current === clearedAt) return;
    marked.current = clearedAt;
    backend.markJoined(code).catch(() => {
      marked.current = undefined;
    });
  }, [counting, clearedAt, code]);

  if (state.status === 'loading') return <Message aside={<LangSwitch />} title={t('들어가는 중')} />;
  if (state.status === 'offline' || state.status === 'error') {
    return <RoomProblem status={state.status} />;
  }

  if (state.status === 'missing') {
    return (
      <Message aside={<LangSwitch />} title={t('{1}번 방을 찾을 수 없습니다', code)}>
        <p className="text-lg text-ink-soft">{t('교실 화면의 번호를 다시 확인해 주세요.')}</p>
        <Link
          to="/"
          className="mt-2 flex h-14 items-center rounded-2xl bg-accent px-8 text-lg font-bold text-white"
        >{t('번호 다시 입력')}</Link>
      </Message>
    );
  }

  if (!room) return null;
  if (room.entry === 'ended') {
    return (
      <Message aside={<LangSwitch />} title={t('끝난 퀴즈입니다')}>
        <p className="text-lg text-ink-soft">{t('{1} 수업의 퀴즈가 끝났습니다. 참여해 주셔서 고맙습니다.', room.title)}</p>
      </Message>
    );
  }
  if (!entered) {
    return (
      <Message aside={<LangSwitch />} title={t('입장이 마감되었습니다')}>
        <p className="text-lg text-balance text-ink-soft">{t('들어오려면 선생님께 말씀해 주세요. 입장을 다시 열면 이 화면이 저절로 바뀝니다.')}</p>
      </Message>
    );
  }
  if (room.entry === 'left') {
    return (
      <Message aside={<LangSwitch />} title={t('잠시 쉬고 있습니다')}>
        <p className="text-lg text-balance text-ink-soft">{t('선생님이 방을 다시 열면 이 화면에서 저절로 이어집니다. 지금은 화면을 닫아도 됩니다.')}</p>
      </Message>
    );
  }
  if (!room.live) {
    return (
      <Message aside={<LangSwitch />} title={t('곧 문제가 시작됩니다')}>
        <div aria-hidden className="order-first mb-2 flex gap-2.5">
          {[0, 1, 2].map((dot) => (
            <span
              key={dot}
              className="size-3.5 animate-waiting rounded-full bg-accent"
              style={{ animationDelay: `${dot * 0.25}s` }}
            />
          ))}
        </div>
        <p className="text-xl font-semibold text-balance">{t('{1}에 들어왔습니다.', room.title)}</p>
        <p className="text-lg text-balance text-ink-soft">{t('이 화면을 켜 두면 문제가 저절로 나타납니다.')}</p>
        <p className="mt-6 text-base text-balance text-ink-soft">{t('이름은 받지 않으며, 참여 표시와 낸 답은 선생님이 삭제할 때까지 보관됩니다.')}</p>
      </Message>
    );
  }

  // 문제가 바뀌면 고르던 답을 비우고 새로 시작한다.
  return (
    <AnswerForm
      key={room.live.questionId}
      room={room}
      live={room.live}
      connected={connected}
    />
  );
}

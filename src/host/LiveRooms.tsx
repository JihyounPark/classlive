import { useState } from 'react';
import { useNavigate } from 'react-router';
import { backend, type LiveQuestion, type Room, type RoomEntry } from '../data';
import { useOwnRoom } from '../data/hooks';
import { RoomCode } from '../ui/RoomCode';
import { TimeText } from '../ui/TimeText';
import { DANGER_LINE, PRIMARY } from './buttons';
import { ConfirmStop } from './ConfirmStep';
import { OpenMark } from './QuestionHeader';
import { useAutopilot, useProgress } from './useAutopilot';
import { useRounds } from './useRounds';
import { t } from '../i18n';

/** 투표 중인지 지켜볼 방의 수. 열어 둔 채 잊은 옛 방까지 모두 지켜보지 않는다. */
const WATCHED = 8;

/** 투표를 멈추지 않고 잠깐 나온 방. 바로 다시 들어가거나 여기서 끝낸다. */
export function LiveRooms({ rooms }: { rooms: RoomEntry[] }) {
  return rooms
    .filter((room) => room.state === 'open')
    .slice(0, WATCHED)
    .map((room) => <LiveRoom key={room.code} code={room.code} />);
}

function LiveRoom({ code }: { code: string }) {
  const state = useOwnRoom(code);
  if (state.status !== 'ready') return null;
  const { room } = state;
  if (!room.live || room.live.review || room.entry === 'left' || room.entry === 'ended') return null;
  return <LiveCard room={room} live={room.live} />;
}

function LiveCard({ room, live }: { room: Room; live: LiveQuestion }) {
  const navigate = useNavigate();
  const progress = useProgress(room, live);
  // 이 화면이 열려 있는 동안에도 시간이 끝나면 마감한다.
  useAutopilot(live, progress);
  const { values, present } = useRounds(room.code, live);
  const [stopping, setStopping] = useState(false);
  const { questions, at, next } = progress;
  // 모든 문제를 내고 마감했으면 진행 중이 아니다. 이전 방에서 다시 들어갈 수 있다.
  if (!live.open && questions && !next) return null;
  return (
    <section
      aria-label={t('투표 진행 중')}
      className="mb-4 flex flex-wrap items-center gap-x-8 gap-y-3 rounded-3xl border-2 border-open bg-open-wash px-5 py-4"
    >
      <div className="min-w-0 flex-1 basis-60">
        <h2 className="text-base font-bold text-open">{t('투표 진행 중')}</h2>
        <p className="text-xl leading-snug font-bold">{room.title}</p>
        <RoomCode code={room.code} size="small" />
      </div>
      <p className="flex flex-wrap items-center gap-x-5 text-lg font-semibold tabular-nums">
        {questions && at >= 0 && (
          <span>{t('{1}번 문제 / 모두 {2}개', at + 1, questions.length)}</span>
        )}
        <OpenMark open={live.open} />
        {live.open && live.timer && <TimeText timer={live.timer} className="text-3xl" />}
        <span>
          <strong className="text-2xl">{values.length}</strong> / {present}{t('명 응답')}</span>
      </p>
      <div className="flex flex-wrap gap-2 max-sm:w-full max-sm:*:flex-1">
        <button
          type="button"
          className={`${DANGER_LINE} px-5! max-sm:px-2!`}
          onClick={() => setStopping(true)}
        >{t('투표 종료')}</button>
        <button type="button" className={`${PRIMARY} px-5! max-sm:px-2! whitespace-nowrap`} onClick={() => navigate(`/host/${room.code}`)}>{t('다시 들어가기')}</button>
      </div>
      {stopping && (
        <ConfirmStop
          onConfirm={async () => {
            await backend.leaveRoom(room.code);
            navigate(`/host/previous/${room.code}`);
          }}
          onClose={() => setStopping(false)}
        />
      )}
    </section>
  );
}

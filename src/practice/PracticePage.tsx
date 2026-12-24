import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import type { Room, RoomState, SavedQuestion } from '../data';
import { RoomBackendContext, useLocalRoom, useQuestions } from '../data/hooks';
import { Panel } from '../host/Panel';
import { Message } from '../ui/Message';
import { shortAnswers } from './answers';
import { castPractice } from './mirror';
import { createSimulation, STUDENTS, type Simulation } from './simulation';
import { t } from '../i18n';

/** 가상 학생 50명과 방의 문제를 미리 진행해 본다. 저장하는 것은 없다. */
export function PracticePage({ room }: { room: Room }) {
  const { questions, failed } = useQuestions(room.code);
  if (failed) return <Message title={t('문제를 읽지 못했습니다. 화면을 새로고침해 주세요.')} />;
  if (!questions) return <Message title={t('불러오는 중')} />;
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
  const [state, setState] = useState<RoomState>({ status: 'loading' });
  const local = useLocalRoom(state);
  const room = local.status === 'ready' ? local.room : null;
  const { questions } = useQuestions(code);
  const navigate = useNavigate();
  useEffect(() => simulation.watchOwnRoom(code, setState), [simulation, code]);
  if (!room || !questions) return null;

  const current = questions.find((question) => question.id === room.live?.baseId);
  const generic = current?.type === 'short' && !shortAnswers(current).fits;
  return (
    <Panel
      room={room}
      practice={{
        note: (
          <p>
            <strong>{t('연습 중 · 가상 학생 {1}명', STUDENTS)}</strong>{' '}
            <span className="text-ink-soft">
              {generic ? t('예상 답이 없어 일반적인 답이 나옵니다') : t('실제 방에는 저장되지 않습니다')}
            </span>
          </p>
        ),
        onRestart,
        onExit: () => navigate(`/host/${code}`),
      }}
    />
  );
}

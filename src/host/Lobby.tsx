import { Link } from 'react-router';
import { backend, type Room } from '../data';
import { useQuestions } from '../data/hooks';
import { Brand } from './Brand';
import { PRIMARY, SECONDARY } from './buttons';
import { JoinGuide } from './JoinGuide';
import { ScreenSetup } from './ScreenSetup';
import { readScreenStats } from './useScreenStats';
import { useAction } from './useAction';

const LINK =
  'flex min-h-12 items-center text-lg font-semibold text-accent-deep underline underline-offset-4';

/** 학생들이 입장하는 동안의 교수 화면. 그대로 공유해도 되게 아직 내지 않은 문제는 보여 주지 않는다. */
export function Lobby({ room }: { room: Room }) {
  const { questions, failed } = useQuestions(room.code);
  const { busy, error, run } = useAction();
  const index = questions?.findIndex((question) => !question.asked) ?? -1;
  const next = questions?.[index];
  const edit = `/host/${room.code}/edit`;
  const problem = failed ? '문제를 읽지 못했습니다. 화면을 새로고침해 주세요.' : error;

  return (
    <main className="flex min-h-dvh flex-col px-[clamp(1.25rem,4vw,4rem)] py-6">
      <div className="flex items-center justify-between gap-6">
        <div className="flex min-w-0 flex-wrap items-center gap-x-6">
          <Brand />
          <p className="min-w-0 text-2xl font-bold">{room.title}</p>
        </div>
        <Link
          to="/host/rooms"
          className="flex min-h-12 shrink-0 items-center text-lg font-semibold text-ink-soft underline underline-offset-4"
        >
          다른 방
        </Link>
      </div>
      <JoinGuide code={room.code}>
        {questions && (
          <div className="mt-2 flex flex-wrap items-center justify-center gap-3">
            {next && (
              <button
                type="button"
                className={PRIMARY}
                disabled={busy}
                onClick={() => void run(() => backend.startQuestion(room.code, next, readScreenStats()))}
              >
                {index + 1}번 문제 시작
              </button>
            )}
            <Link to={edit} className={`${next ? SECONDARY : PRIMARY} flex items-center`}>
              {questions.length ? `문제 목록 (${questions.length}개)` : '문제 넣기'}
            </Link>
          </div>
        )}
        <ScreenSetup room={room} />
        {!!questions?.length && (
          <div className="flex flex-wrap justify-center gap-x-6">
            {questions.some((question) => question.asked) && (
              <Link to={`/host/${room.code}/results`} className={LINK}>
                낸 문제 결과 모아 보기
              </Link>
            )}
            <Link to={`/host/${room.code}/practice`} className={LINK}>
              가상 학생 50명으로 연습하기
            </Link>
          </div>
        )}
        <p role="alert" className="text-lg font-semibold text-danger">
          {problem}
        </p>
      </JoinGuide>
    </main>
  );
}

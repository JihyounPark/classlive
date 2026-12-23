import { Link } from 'react-router';
import { backend, type Room } from '../data';
import { useQuestions } from '../data/hooks';
import { RoomCode } from '../ui/RoomCode';
import { Brand } from './Brand';
import { PRIMARY, SECONDARY } from './buttons';
import { JoinQr } from './JoinQr';
import { useAction } from './useAction';

/** 학생들이 입장하는 동안 띄워 두는 공유 화면. 아직 내지 않은 문제는 보여 주지 않는다. */
export function Lobby({ room }: { room: Room }) {
  const address = `${location.host}${location.pathname}`.replace(/\/$/, '');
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
      <div className="my-auto grid grid-cols-1 items-center gap-10 py-6 lg:grid-cols-2 lg:gap-16">
        <JoinQr code={room.code} className="w-full max-w-[min(100%,68dvh)] justify-self-center" />
        <section className="flex min-w-0 flex-col items-center gap-5 text-center">
          <h1 className="text-[clamp(1.75rem,2.6vw,3rem)] leading-snug font-bold">
            카메라로 QR을 찍거나
            <br />
            접속해 방 번호를 입력하세요
          </h1>
          <p className="text-[clamp(1.375rem,2vw,2.25rem)] font-semibold break-all text-accent-deep">
            {address}
          </p>
          <RoomCode code={room.code} size="large" />
          {questions && (
            <div className="mt-2 flex flex-wrap items-center justify-center gap-3">
              {next && (
                <button
                  type="button"
                  className={PRIMARY}
                  disabled={busy}
                  onClick={() => void run(() => backend.startQuestion(room.code, next))}
                >
                  {index + 1}번 문제 시작
                </button>
              )}
              <Link to={edit} className={`${next ? SECONDARY : PRIMARY} flex items-center`}>
                {questions.length ? `문제 목록 (${questions.length}개)` : '문제 넣기'}
              </Link>
            </div>
          )}
          {!!questions?.length && (
            <Link
              to={`/host/${room.code}/practice`}
              className="flex min-h-12 items-center text-lg font-semibold text-accent-deep underline underline-offset-4"
            >
              가상 학생 50명으로 연습하기
            </Link>
          )}
          <p role="alert" className="text-lg font-semibold text-danger">
            {problem}
          </p>
        </section>
      </div>
    </main>
  );
}

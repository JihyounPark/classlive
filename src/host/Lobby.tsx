import { Link } from 'react-router';
import type { Room } from '../data';
import { RoomCode } from '../ui/RoomCode';
import { QuestionForm } from './QuestionForm';

/** 학생들이 입장하는 동안 띄워 두고, 문제를 쓰는 화면 */
export function Lobby({ room }: { room: Room }) {
  const address = `${location.host}${location.pathname}`.replace(/\/$/, '');
  return (
    <main className="flex min-h-dvh flex-col px-[clamp(1.25rem,4vw,4rem)] py-8">
      <div className="flex items-center justify-between gap-6">
        <p className="min-w-0 text-2xl font-bold">{room.title}</p>
        <Link
          to="/host"
          className="flex min-h-12 shrink-0 items-center text-lg font-semibold text-ink-soft underline underline-offset-4"
        >
          다른 방
        </Link>
      </div>
      <div className="my-auto grid grid-cols-1 items-center gap-12 py-8 lg:grid-cols-2 lg:gap-16">
        <section className="flex min-w-0 flex-col items-center gap-6 text-center">
          <h1 className="text-[clamp(1.75rem,2.6vw,3rem)] leading-snug font-bold">
            휴대폰으로 접속해
            <br />방 번호를 입력하세요
          </h1>
          <RoomCode code={room.code} size="large" />
          <p className="text-[clamp(1.375rem,2vw,2.25rem)] font-semibold break-all text-accent-deep">
            {address}
          </p>
        </section>
        <QuestionForm code={room.code} />
      </div>
    </main>
  );
}

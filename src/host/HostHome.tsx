import { Link } from 'react-router';
import { backend } from '../data';
import { Brand } from './Brand';

const CARD =
  'flex min-h-40 flex-col justify-center rounded-3xl px-7 py-6 transition-colors sm:min-h-56';

export function HostHome() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-3xl flex-col px-5 py-6">
      <div className="flex items-center justify-between">
        <Brand />
        <button
          type="button"
          className="min-h-12 px-2 text-lg font-semibold text-ink-soft underline underline-offset-4"
          onClick={() => void backend.signOutTeacher()}
        >
          로그아웃
        </button>
      </div>
      <nav aria-label="홈" className="my-auto grid gap-4 py-10 sm:grid-cols-2">
        <Link
          to="/host/questions"
          className={`${CARD} border-2 border-line bg-surface hover:bg-accent-wash`}
        >
          <span className="text-3xl font-bold">문제 만들기</span>
          <span className="mt-2 text-lg text-ink-soft">수업 전에 문제와 문제 그룹을 준비합니다.</span>
        </Link>
        <Link to="/host/rooms" className={`${CARD} bg-accent text-white hover:bg-accent-deep`}>
          <span className="text-3xl font-bold">문제 내기</span>
          <span className="mt-2 text-lg">준비한 문제를 골라 방을 만들거나, 쓰던 방을 엽니다.</span>
        </Link>
      </nav>
    </main>
  );
}

import { Link } from 'react-router';
import { backend } from '../data';
import { Brand } from './Brand';

const PAGES = [
  { key: 'questions', to: '/host/questions', label: '문제 만들기' },
  { key: 'rooms', to: '/host/rooms', label: '문제 내기' },
] as const;

/** 준비 화면의 머리. 휴대폰에서는 다른 화면으로 가는 링크 하나만 둔다. */
export function HostHeader({ page }: { page: (typeof PAGES)[number]['key'] }) {
  const other = PAGES.find(({ key }) => key !== page)!;
  return (
    <header className="flex items-center justify-between gap-6 px-5 py-2 md:border-b md:border-line md:bg-surface md:px-7">
      <div className="flex items-center gap-10">
        <Brand />
        <nav aria-label="메뉴" className="hidden gap-8 md:flex">
          {PAGES.map(({ key, to, label }) => (
            <Link
              key={key}
              to={to}
              aria-current={key === page ? 'page' : undefined}
              className="flex min-h-12 items-center border-b-4 border-transparent text-lg font-bold text-ink-soft aria-[current]:border-accent aria-[current]:text-ink"
            >
              {label}
            </Link>
          ))}
        </nav>
      </div>
      <button
        type="button"
        className="hidden min-h-12 text-lg font-semibold text-ink-soft underline underline-offset-4 md:block"
        onClick={() => void backend.signOutTeacher()}
      >
        로그아웃
      </button>
      <Link
        to={other.to}
        className="flex min-h-12 items-center text-lg font-semibold text-accent-deep underline underline-offset-4 md:hidden"
      >
        {other.label}로 가기
      </Link>
    </header>
  );
}

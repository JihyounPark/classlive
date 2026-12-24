import { Link } from 'react-router';
import { backend } from '../data';
import { Brand } from './Brand';

const PAGES = [
  { key: 'questions', to: '/host/questions', label: '문제 만들기' },
  { key: 'rooms', to: '/host/rooms', label: '문제 내기' },
  { key: 'previous', to: '/host/previous', label: '이전 방' },
] as const;

/** 준비 화면의 머리. 휴대폰에서는 메뉴를 둘째 줄에 놓는다. */
export function HostHeader({ page }: { page: (typeof PAGES)[number]['key'] }) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-x-10 border-b border-line bg-surface px-5 pt-1 md:px-7 md:pt-2">
      <Brand />
      <nav
        aria-label="메뉴"
        className="flex gap-6 max-md:order-last max-md:w-full max-md:justify-between md:mr-auto md:gap-8"
      >
        {PAGES.map(({ key, to, label }) => (
          <Link
            key={key}
            to={to}
            aria-current={key === page ? 'page' : undefined}
            className="flex min-h-12 items-center border-b-4 border-transparent text-lg font-bold whitespace-nowrap text-ink-soft aria-[current]:border-accent aria-[current]:text-ink"
          >
            {label}
          </Link>
        ))}
      </nav>
      <button
        type="button"
        className="min-h-12 text-lg font-semibold text-ink-soft underline underline-offset-4"
        onClick={() => void backend.signOutTeacher()}
      >
        로그아웃
      </button>
    </header>
  );
}

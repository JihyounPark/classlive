import type { ReactNode } from 'react';

/** 제어판 칸의 번호와 제목 */
export function Step({ number, children }: { number: number; children: ReactNode }) {
  return (
    <h2 className="flex items-center gap-2.5 text-xl font-bold whitespace-nowrap">
      <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-accent text-lg text-white">{number}</span>
      {children}
    </h2>
  );
}

const TONES = {
  good: 'bg-open-wash text-open',
  plain: 'bg-track text-ink-soft',
  blue: 'bg-accent-wash text-accent-deep',
  bad: 'bg-danger/10 text-danger',
};

/** 지금 상태를 색과 글자로 알리는 작은 표시 */
export function Chip({ tone, children }: { tone: keyof typeof TONES; children: ReactNode }) {
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-base font-bold whitespace-nowrap ${TONES[tone]}`}
    >
      <span aria-hidden className="size-2.5 rounded-full bg-current" />
      {children}
    </span>
  );
}

import type { ReactNode } from 'react';
import type { LiveQuestion } from '../data';
import { RoomCode } from '../ui/RoomCode';
import { TimeText } from '../ui/TimeText';
import { t } from '../i18n';

/** 답을 받는 중인지 색과 글자로 알린다. */
export function OpenMark({ open }: { open: boolean }) {
  return (
    <span className={`whitespace-nowrap ${open ? 'text-open' : 'text-ink-soft'}`}>
      <span
        aria-hidden
        className={`mr-2 inline-block size-[0.65em] rounded-full ${open ? 'bg-open' : 'border-2 border-ink-soft'}`}
      />
      {open ? t('답변 받는 중') : t('마감')}
    </span>
  );
}

/** 방 번호, 남은 시간, 몇 명이 답했는지. 휴대폰의 교수 화면과 강의실 화면이 함께 쓴다. */
export function QuestionHeader({
  code,
  live,
  answered,
  present,
  brand,
  children,
}: {
  code: string;
  live: LiveQuestion;
  answered: number;
  present: number;
  brand?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-x-8 gap-y-0 border-b border-line bg-surface px-[clamp(1.25rem,4vw,4rem)] py-2 sm:gap-y-3 sm:py-4">
      <div className="flex flex-wrap items-center gap-x-3 sm:gap-x-4">
        {/* 좁은 휴대폰에서는 아이콘만 남기거나 빼서 한 줄에 담아 통계 자리를 남긴다. */}
        {brand && <span className="max-[479px]:hidden">{brand}</span>}
        <span className="hidden text-2xl font-semibold md:inline">{t('방 번호')}</span>
        <RoomCode code={code} size="small" />
        {children}
      </div>
      <div className="flex flex-wrap items-center gap-x-4 text-lg font-semibold sm:gap-x-8 sm:text-2xl">
        {live.open && live.timer && <TimeText timer={live.timer} className="text-3xl sm:text-5xl" />}
        <OpenMark open={live.open} />
        <span className="whitespace-nowrap tabular-nums">{t('응답')}{' '}
          <strong data-testid="answer-count" className="text-3xl sm:text-4xl">
            {answered}
          </strong>
          {' / '}
          <span data-testid="present-count">{present}</span>{t('명')}</span>
      </div>
    </header>
  );
}

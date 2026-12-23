import { useState, type ReactNode } from 'react';
import { RoomCode } from '../ui/RoomCode';
import { SECONDARY } from './buttons';
import { Dialog } from './Dialog';
import { JoinQr } from './JoinQr';

/** 방 번호, 받는 중인지, 몇 명이 답했는지. 교수 화면과 강의실 화면이 함께 쓴다. */
export function QuestionHeader({
  code,
  open,
  answered,
  present,
  brand,
  children,
}: {
  code: string;
  open: boolean;
  answered: number;
  present: number;
  brand?: ReactNode;
  children?: ReactNode;
}) {
  const [showQr, setShowQr] = useState(false);
  return (
    <header className="flex flex-wrap items-center justify-between gap-x-8 gap-y-0 border-b sm:gap-y-3 border-line bg-surface px-[clamp(1.25rem,4vw,4rem)] py-2 sm:py-4">
      <div className="flex flex-wrap items-center gap-x-3 sm:gap-x-4">
        {/* 좁은 휴대폰에서는 아이콘만 남기거나 빼서 한 줄에 담아 통계 자리를 남긴다. */}
        {brand && <span className="max-[391px]:hidden">{brand}</span>}
        <span className="hidden text-2xl font-semibold sm:inline">방 번호</span>
        <RoomCode code={code} size="small" />
        <button
          type="button"
          className="min-h-12 text-lg font-semibold text-accent-deep sm:text-xl underline underline-offset-4"
          onClick={() => setShowQr(true)}
        >
          QR 보기
        </button>
        {children}
      </div>
      <div className="flex flex-wrap items-center gap-x-6 text-xl font-semibold sm:gap-x-8 sm:text-2xl">
        <span className={open ? 'text-open' : 'text-ink-soft'}>
          <span
            aria-hidden
            className={`mr-3 inline-block size-4 rounded-full ${open ? 'bg-open' : 'border-2 border-ink-soft'}`}
          />
          {open ? '답변 받는 중' : '마감'}
        </span>
        <span className="whitespace-nowrap tabular-nums">
          응답{' '}
          <strong data-testid="answer-count" className="text-3xl sm:text-4xl">
            {answered}
          </strong>
          {' / '}
          <span data-testid="present-count">{present}</span>명
        </span>
      </div>
      {showQr && (
        <Dialog label="입장 QR 코드" onClose={() => setShowQr(false)} className="max-w-fit">
          <div className="flex flex-col items-center gap-4">
            <JoinQr code={code} className="w-[min(70dvh,75vw)]" />
            <RoomCode code={code} size="small" />
            <button type="button" className={SECONDARY} onClick={() => setShowQr(false)}>
              닫기
            </button>
          </div>
        </Dialog>
      )}
    </header>
  );
}

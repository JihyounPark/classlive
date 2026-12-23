import { useEffect, useState, type ReactNode } from 'react';
import {
  backend as savedBackend,
  extendTimer,
  pauseTimer,
  resumeTimer,
  type LiveChange,
  type LiveQuestion,
  type Room,
  type SavedQuestion,
} from '../data';
import { useRoomBackend } from '../data/hooks';
import { RoomCode } from '../ui/RoomCode';
import { TimeBar } from '../ui/TimeBar';
import { TimeText } from '../ui/TimeText';
import { useWide } from '../ui/useMedia';
import { Brand } from './Brand';
import { PRIMARY, SECONDARY } from './buttons';
import { ClassroomButton } from './ClassroomButton';
import { QrDialog } from './QrDialog';
import { QuestionBoard, SHOWN } from './QuestionBoard';
import { OpenMark, QuestionHeader } from './QuestionHeader';
import { useAction } from './useAction';
import { useAutopilot, useProgress } from './useAutopilot';
import { useRounds } from './useRounds';
import { useStageScale } from './useStageScale';
import { ViewSwitch } from './ViewSwitch';

const LINK = 'min-h-12 text-lg font-semibold text-accent-deep underline underline-offset-4';
/** 옆 칸에 들어가는 크기 */
const SIDE = 'min-h-12! px-1! text-lg! leading-tight';
/** 휴대폰에서 두 칸으로 나란히 놓이는 크기 */
const COMPACT = 'max-sm:min-h-12 max-sm:px-1 max-sm:text-base max-sm:leading-tight';

/** 버튼 자리가 바뀐 뒤 누르기를 받지 않는 시간 */
const SETTLE_MS = 700;

/** 문제를 진행하는 교수 화면. 답을 받는 동안에도 통계를 늘 보여 준다. */
export function Stage({
  room,
  live,
  practice = false,
  note,
  onComplete,
}: {
  room: Room;
  live: LiveQuestion;
  practice?: boolean;
  /** 버튼 가까이에 보일 안내. 휴대폰에서는 두 줄까지만 쓴다. */
  note?: ReactNode;
  /** 마지막 문제까지 끝내면 결과를 모아 보는 화면으로 간다. */
  onComplete: () => void;
}) {
  useStageScale();
  const wide = useWide();
  const backend = useRoomBackend();
  const { values, present, first, failed } = useRounds(room.code, live);
  const { busy: saving, error, run } = useAction();
  const settled = useSettled(`${live.questionId} ${live.open}`);
  const busy = saving || !settled;
  const [qr, setQr] = useState(false);
  // 아래쪽 버튼으로 시작했어도 문제와 통계가 있는 맨 위부터 보인다.
  // 새 브라우저의 scrollTo는 Promise를 돌려주므로, 정리 함수로 넘어가지 않게 값을 버린다.
  useEffect(() => void scrollTo(0, 0), []);
  const progress = useProgress(room, live);
  useAutopilot(live, progress);
  const { questions, at, current, next, nextIndex, close, advance } = progress;
  const { open, timer, answer, showResult } = live;
  // 한 문제만 냈으면 모아 볼 것이 없다.
  const complete = !next && (questions?.filter((question) => question.asked).length ?? 0) > 1;
  const correct = current?.answer ?? null;
  const problem = failed ? '응답을 받지 못하고 있습니다. 화면을 새로고침해 주세요.' : error;
  const change = (part: LiveChange) => void run(() => backend.updateLive(room.code, part));
  const finish = () =>
    void run(() => {
      const ending = backend.endQuestion(room.code);
      if (complete) onComplete();
      return ending;
    });
  const revote = (question: SavedQuestion) =>
    void run(() =>
      backend.startQuestion(room.code, question, { showResult: false, once: room.settings.once, round: 2 }),
    );

  const size = wide ? SIDE : COMPACT;
  // key가 없으면 React가 마감 전 버튼을 마감 뒤의 다른 버튼으로 바꿔 써서, 누르던 것이 엉뚱한 일을 한다.
  const button = (key: string, label: ReactNode, onClick: () => void, primary = false, className = '') => (
    <button
      key={key}
      type="button"
      className={`${primary ? PRIMARY : SECONDARY} ${size} ${className}`}
      disabled={busy}
      onClick={onClick}
    >
      {label}
    </button>
  );
  const buttons = {
    result: button('result', showResult ? '강의실에 결과 숨기기' : '강의실에 결과 보이기', () =>
      change({ showResult: !showResult }),
    ),
    close: button('close', '지금 마감', () => void run(close), true, wide ? 'min-h-14! text-xl!' : ''),
    // 답을 받는 동안 공개하면 보고 고칠 수 있으므로 마감한 뒤에만 보인다.
    answer:
      correct !== null &&
      button('answer', answer === null ? '정답 보이기' : '정답 숨기기', () =>
        change({ answer: answer === null ? correct : null }),
      ),
    reopen: button('reopen', '마감 취소', () => change({ open: true, answer: null, timer: null })),
    revote: live.round === 1 && current && button('revote', '토론하고 다시 투표', () => revote(current)),
    finish: button('finish', complete ? '그룹 완료' : '문제 끝내기', finish, !next),
    next:
      next &&
      button('next', `다음 문제 (${nextIndex + 1}번)`, () => void run(advance), true, wide ? 'min-h-14! text-xl!' : ''),
    extend: timer && button('extend', '+ 10초', () => change({ timer: extendTimer(timer, 10) })),
    pause:
      timer &&
      button('pause', timer.endsAt === null ? '시간 다시 재기' : '시간 멈추기', () =>
        change({ timer: timer.endsAt === null ? resumeTimer(timer) : pauseTimer(timer) }),
      ),
  };
  const shown = !open && live.round === 2 && (
    <ViewSwitch label="보일 결과" options={SHOWN} value={live.shown} onChange={(next) => change({ shown: next })} />
  );
  const countdown = !open && timer && (
    <p className="flex flex-wrap items-center gap-x-3 text-lg font-semibold">
      <span>
        <TimeText timer={timer} /> 뒤 다음 문제
      </span>
      <button type="button" className={LINK} disabled={busy} onClick={() => change({ timer: null })}>
        자동 넘기기 멈추기
      </button>
    </p>
  );
  const alert = (
    <p role="alert" className="text-xl font-semibold text-danger empty:hidden">
      {problem}
    </p>
  );
  const board = (
    <QuestionBoard code={room.code} live={live} values={values} first={first} showResult readOnly={false} />
  );
  const qrDialog = qr && (
    <QrDialog
      code={room.code}
      onClose={() => setQr(false)}
      controls={{
        onClassroom: live.qr,
        setOnClassroom: (show) => change({ qr: show }),
        entry: practice ? undefined : room.entry,
        setEntry: (entry) => void run(() => savedBackend.setEntry(room.code, entry)),
        disabled: busy,
      }}
    />
  );
  const showQr = (
    <button type="button" className={LINK} onClick={() => setQr(true)}>
      QR 보기
    </button>
  );
  const classroom = (className: string) => (
    <ClassroomButton room={room} live={live} practice={practice} className={className}>
      강의실 화면
    </ClassroomButton>
  );

  if (wide) {
    return (
      <main className="grid min-h-dvh grid-cols-[minmax(0,1fr)_20rem]">
        <div className="flex min-w-0 flex-col">
          <div className="flex items-center gap-4 px-[clamp(1.25rem,3vw,3rem)] pt-4">
            <Brand />
            <p className="min-w-0 truncate text-lg font-semibold text-ink-soft">{room.title}</p>
          </div>
          {board}
        </div>
        <aside
          aria-label="진행"
          className="sticky top-0 flex h-dvh flex-col gap-3 overflow-y-auto border-l border-line bg-surface p-5"
        >
          <p className="flex items-baseline justify-between gap-2 text-lg font-semibold">
            <span>{open && timer ? '남은 시간' : ''}</span>
            <OpenMark open={open} />
          </p>
          {open && timer && (
            <div className="grid gap-3 border-b border-line pb-4">
              <TimeText timer={timer} className="text-6xl leading-none" />
              <TimeBar timer={timer} />
              <div className="grid grid-cols-2 gap-2">
                {buttons.extend}
                {buttons.pause}
              </div>
            </div>
          )}
          <p className="text-xl font-semibold text-ink-soft tabular-nums">
            <strong data-testid="answer-count" className="text-5xl text-ink">
              {values.length}
            </strong>{' '}
            / <span data-testid="present-count">{present}</span>명 응답
          </p>
          {alert}
          {countdown}
          <div className="grid gap-2">
            {open ? (
              <>
                {buttons.close}
                {buttons.result}
              </>
            ) : (
              <>
                {buttons.next}
                {!next && buttons.finish}
                {buttons.revote}
                {shown && (
                  <div>
                    <p className="mb-1 text-base font-semibold">보일 결과</p>
                    {shown}
                  </div>
                )}
                {buttons.answer}
                {buttons.result}
                <div className={next ? 'grid grid-cols-2 gap-2' : 'grid'}>
                  {next && buttons.finish}
                  {buttons.reopen}
                </div>
                {buttons.revote && (
                  <p className="text-base leading-snug text-ink-soft">
                    토론이 끝난 뒤 누르면 바로 다시 투표를 받습니다. 처음 결과는 지워지지 않습니다.
                  </p>
                )}
              </>
            )}
          </div>
          {questions && at >= 0 && <Steps questions={questions} at={at} />}
          <div className="mt-auto border-t border-line pt-3">
            {note}
            <div className="flex items-center justify-between gap-2">
              <RoomCode code={room.code} size="small" />
              {showQr}
            </div>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {button('qr', live.qr ? 'QR 내리기' : '강의실에 QR', () => change({ qr: !live.qr }))}
              {classroom(`${SECONDARY} ${SIDE}`)}
            </div>
          </div>
        </aside>
        {qrDialog}
      </main>
    );
  }

  return (
    <main className="flex min-h-dvh flex-col">
      <QuestionHeader
        code={room.code}
        live={live}
        answered={values.length}
        present={present}
        brand={<Brand compact />}
      >
        {showQr}
        {classroom(LINK)}
      </QuestionHeader>
      {board}

      {/* 휴대폰에서는 통계를 내려 보는 동안에도 버튼이 손에 닿게 아래에 붙여 둔다. */}
      <footer className="border-t border-line bg-surface px-[clamp(1.25rem,4vw,4rem)] py-3 tall:sticky tall:bottom-0">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
          {note}
          {alert}
          {countdown}
          {shown}
          <div className="stage-actions w-full">
            {open ? (
              <>
                {buttons.extend}
                {buttons.pause}
                {buttons.result}
                {buttons.close}
              </>
            ) : (
              <>
                {buttons.result}
                {buttons.answer}
                {buttons.revote}
                {buttons.reopen}
                {buttons.finish}
                {buttons.next}
              </>
            )}
          </div>
        </div>
      </footer>
      {qrDialog}
    </main>
  );
}

/**
 * 마감되거나 다음 문제로 넘어가면 버튼 자리가 바뀐다. 시간이 끝나는 순간 누르거나 두 번 누른 것이
 * 새로 그 자리에 온 버튼으로 가지 않게 잠깐 기다린다.
 */
function useSettled(step: string) {
  const [settled, setSettled] = useState('');
  useEffect(() => {
    const wait = setTimeout(() => setSettled(step), SETTLE_MS);
    return () => clearTimeout(wait);
  }, [step]);
  return settled === step;
}

/** 몇 번째 문제인지, 어느 문제를 냈는지 */
function Steps({ questions, at }: { questions: SavedQuestion[]; at: number }) {
  return (
    <div className="border-t border-line pt-3">
      <p className="text-lg font-semibold tabular-nums">
        문제 {at + 1} / {questions.length}
      </p>
      <div aria-hidden className="mt-2 flex flex-wrap gap-1.5">
        {questions.map((question, index) => (
          <span
            key={question.id}
            className={`grid h-9 min-w-9 place-items-center rounded-lg px-2 text-base font-bold tabular-nums ${
              index === at
                ? 'bg-accent text-white'
                : question.asked
                  ? 'bg-track text-ink-soft'
                  : 'border-2 border-line'
            }`}
          >
            {index !== at && question.asked ? `✓ ${index + 1}` : index + 1}
          </span>
        ))}
      </div>
    </div>
  );
}

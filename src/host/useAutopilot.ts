import { useEffect, useRef } from 'react';
import { startTimer, type LiveQuestion, type Room } from '../data';
import { useQuestions, useRoomBackend } from '../data/hooks';

/** 자동으로 넘길 때 마감하고 기다리는 시간 */
export const RESULT_SECONDS = 10;
/** 저장에 실패했을 때 다시 해 보기까지 기다리는 시간 */
const RETRY_MS = 3000;

/** 진행 중인 문제의 앞뒤와, 마감하고 다음으로 넘어가는 방법 */
export function useProgress(room: Room, live: LiveQuestion | null) {
  const backend = useRoomBackend();
  const { questions, failed } = useQuestions(room.code);
  const at = questions?.findIndex((question) => question.id === live?.baseId) ?? -1;
  // 지금 문제 뒤에서 아직 내지 않은 첫 문제
  const later = questions?.findIndex((question, i) => i > at && !question.asked) ?? -1;
  // 순서를 건너뛰고 냈으면 앞에 남은 문제로 돌아간다.
  const nextIndex = later >= 0 ? later : (questions?.findIndex((question) => !question.asked) ?? -1);
  const next = questions?.[nextIndex];
  const current = questions?.[at];
  const { once, auto, reveal, stats } = room.settings;

  const close = () =>
    backend.updateLive(room.code, {
      open: false,
      // 자동으로 넘기는 방이면 다음 문제까지 시간을 잰다. 마지막 문제는 그대로 띄워 둔다.
      timer: auto && next ? startTimer(RESULT_SECONDS) : null,
      ...(reveal && { showResult: true, qr: false }),
      // 자동으로 넘기면 정답을 공개할 틈이 없으므로 결과와 함께 보인다.
      ...(reveal && auto && { answer: current?.answer ?? null }),
    });
  /** 다시 답을 받는다. 마감하면서 바뀐 강의실 화면도 되돌린다. */
  const reopen = () =>
    backend.updateLive(room.code, { open: true, answer: null, timer: null, showResult: stats });
  const advance = async () => {
    if (next) await backend.startQuestion(room.code, next, { showResult: stats, once });
  };
  return { questions, failed, at, current, next, nextIndex, close, reopen, advance };
}

type Progress = ReturnType<typeof useProgress>;

/**
 * 시간이 끝나면 마감하고, 자동으로 넘기는 방이면 다음 문제를 시작한다.
 * 교수 화면이 가려져 느려질 때를 위해 강의실 화면도 조금 늦게(grace) 같은 일을 한다.
 */
export function useAutopilot(live: LiveQuestion | null, { questions, close, advance }: Progress, grace = 0) {
  const act = useRef(async () => {});
  act.current = async () => {
    if (live?.open) await close();
    else await advance();
  };
  const ready = live !== null && !live.review && questions !== null;
  const endsAt = live?.timer?.endsAt ?? null;
  useEffect(() => {
    if (!ready || endsAt === null) return;
    let waitUntil = endsAt + grace;
    const check = setInterval(() => {
      if (Date.now() < waitUntil) return;
      waitUntil = Date.now() + RETRY_MS;
      act.current().catch(console.error);
    }, 200);
    return () => clearInterval(check);
  }, [ready, endsAt, grace]);
}

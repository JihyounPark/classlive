import type { Timer } from './types';

/**
 * 시간을 정한 컴퓨터와 이 기기의 시계 차이를 어림한다. 휴대폰 시계가 틀려도 남은 시간이 맞게 보인다.
 * 바뀐 내용이 막 도착했으면 방금 쓴 것이므로 그 시각과 지금의 차이가 곧 시계 차이다.
 * 중간에 들어와 언제 쓴 것인지 모르면 두 시계가 맞다고 보되, 앞으로 쓸 시각이 적혀 있으면 그만큼 당긴다.
 */
export function createClock(known: number | null = null, remember: (shift: number) => void = () => {}) {
  let shift = known;
  let last: number | null = null;
  return (writtenAt: number, justArrived: boolean, now = Date.now()): number => {
    if (writtenAt !== last) {
      last = writtenAt;
      const gap = writtenAt - now;
      shift = justArrived ? gap : Math.max(shift ?? 0, gap);
      remember(shift);
    }
    return shift ?? 0;
  };
}

export function startTimer(seconds: number | null, now = Date.now()): Timer | null {
  if (seconds === null) return null;
  const total = seconds * 1000;
  return { total, endsAt: now + total, left: total };
}

export const timeLeft = ({ endsAt, left }: Timer, now = Date.now()) =>
  endsAt === null ? left : Math.max(0, endsAt - now);

export const pauseTimer = (timer: Timer, now = Date.now()): Timer => ({
  ...timer,
  endsAt: null,
  left: timeLeft(timer, now),
});

export const resumeTimer = (timer: Timer, now = Date.now()): Timer => ({
  ...timer,
  endsAt: now + timer.left,
});

/** 남은 시간을 늘린다. 막대가 넘치지 않게 전체 시간도 함께 맞춘다. */
export function extendTimer(timer: Timer, seconds: number, now = Date.now()): Timer {
  const left = timeLeft(timer, now) + seconds * 1000;
  return {
    total: Math.max(timer.total, left),
    endsAt: timer.endsAt === null ? null : now + left,
    left,
  };
}

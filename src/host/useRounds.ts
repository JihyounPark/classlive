import type { LiveQuestion } from '../data';
import { useAnswers } from '../data/hooks';

/** 지금 받는 답과, 다시 투표한 문제이면 처음 낸 답. 처음 투표뿐이면 first는 null */
export function useRounds(code: string, live: LiveQuestion) {
  const now = useAnswers(code, live.questionId);
  const before = useAnswers(code, live.round === 2 ? live.baseId : null);
  return {
    ...now,
    first: live.round === 2 ? before.values : null,
    failed: now.failed || before.failed,
  };
}

import { hasAnswer, readLive, saveAnswer } from './backend';
import { DEMO_WEIGHTS, VIRTUAL_STUDENT_COUNT } from './sample';

export function pickWeighted(weights: number[], random: number): number {
  let rest = random * weights.reduce((sum, weight) => sum + weight, 0);
  for (const [index, weight] of weights.entries()) {
    rest -= weight;
    if (rest < 0) return index;
  }
  return weights.length - 1;
}

/** 답을 받는 동안 가상 학생이 0.5초마다 한 명씩 답한다. 돌려받은 함수를 부르면 멈춘다. */
export function startVirtualStudents(): () => void {
  const timer = setInterval(() => {
    const live = readLive();
    if (!live?.open) return;
    const weights = DEMO_WEIGHTS[live.questionId] ?? live.options.map(() => 1);
    for (let i = 1; i <= VIRTUAL_STUDENT_COUNT; i++) {
      const uid = `virtual-${i}`;
      if (hasAnswer(live.questionId, uid)) continue;
      saveAnswer(live.questionId, uid, pickWeighted(weights, Math.random()));
      return;
    }
  }, 500);
  return () => clearInterval(timer);
}

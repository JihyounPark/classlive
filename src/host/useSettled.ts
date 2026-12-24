import { useEffect, useState } from 'react';

/** 버튼 자리가 바뀐 뒤 누르기를 받지 않는 시간 */
const SETTLE_MS = 700;

/**
 * 마감되거나 다음 문제로 넘어가면 버튼 자리가 바뀐다. 시간이 끝나는 순간 누르거나 두 번 누른 것이
 * 새로 그 자리에 온 버튼으로 가지 않게 잠깐 기다린다.
 */
export function useSettled(step: string) {
  // 처음 열었을 때는 기다릴 것이 없다.
  const [settled, setSettled] = useState(step);
  useEffect(() => {
    const wait = setTimeout(() => setSettled(step), SETTLE_MS);
    return () => clearTimeout(wait);
  }, [step]);
  return settled === step;
}

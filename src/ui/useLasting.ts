import { useEffect, useState } from 'react';

/** active가 정한 시간 동안 이어졌을 때만 참. 잠깐 스친 상태로 화면이 깜박이지 않게 한다. */
export function useLasting(active: boolean, delay: number): boolean {
  const [lasting, setLasting] = useState(false);
  useEffect(() => {
    if (!active) return;
    const timer = setTimeout(() => setLasting(true), delay);
    return () => {
      clearTimeout(timer);
      setLasting(false);
    };
  }, [active, delay]);
  return active && lasting;
}

import { useState } from 'react';

const KEY = 'classlive:hide-questions';

/** 화면을 공유 중일 때 아직 내지 않은 문제와 정답을 가린다. 고른 것은 다른 화면에서도 이어진다. */
export function useHideContent(): [boolean, (hidden: boolean) => void] {
  const [hidden, setHidden] = useState(() => localStorage.getItem(KEY) === 'yes');
  return [
    hidden,
    (next) => {
      localStorage.setItem(KEY, next ? 'yes' : 'no');
      setHidden(next);
    },
  ];
}

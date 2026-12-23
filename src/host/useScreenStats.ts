import { useState } from 'react';

const KEY = 'classlive:screen-stats';

/** 문제를 시작할 때 강의실 화면에도 통계를 보일지. 처음에는 먼저 낸 답에 끌리지 않게 숨긴다. */
export const readScreenStats = () => localStorage.getItem(KEY) === 'yes';

/** 마지막에 고른 것을 다음 문제와 다음 수업에도 쓴다. */
export function useScreenStats(): [boolean, (show: boolean) => void] {
  const [show, setShow] = useState(readScreenStats);
  return [
    show,
    (next) => {
      localStorage.setItem(KEY, next ? 'yes' : 'no');
      setShow(next);
    },
  ];
}

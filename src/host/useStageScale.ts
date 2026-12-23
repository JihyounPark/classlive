import { useLayoutEffect } from 'react';

let users = 0;

/** 이 화면이 떠 있는 동안 글자와 간격을 화면 폭에 맞춰 키운다. */
export function useStageScale() {
  useLayoutEffect(() => {
    users += 1;
    document.documentElement.toggleAttribute('data-stage', true);
    return () => {
      users -= 1;
      document.documentElement.toggleAttribute('data-stage', users > 0);
    };
  }, []);
}

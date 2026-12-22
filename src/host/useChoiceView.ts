import { useState } from 'react';

export type ChoiceView = 'bar' | 'pie';
const KEY = 'classlive:choice-view';

/** 고른 차트 모양은 다음 문제와 새로고침 뒤에도 그대로 둔다. */
export function useChoiceView(): [ChoiceView, (view: ChoiceView) => void] {
  const [view, setView] = useState<ChoiceView>(() =>
    localStorage.getItem(KEY) === 'pie' ? 'pie' : 'bar',
  );
  return [
    view,
    (next) => {
      localStorage.setItem(KEY, next);
      setView(next);
    },
  ];
}

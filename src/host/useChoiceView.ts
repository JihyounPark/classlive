import { useEffect, useState } from 'react';

import type { ChoiceView } from '../data';

const KEY = 'classlive:choice-view';
/** 같은 창의 다른 차트에 알린다. storage 이벤트는 다른 창에만 간다. */
const CHANGED = 'classlive:choice-view-changed';

const read = (): ChoiceView => (localStorage.getItem(KEY) === 'pie' ? 'pie' : 'bar');

/** 방을 열지 않고 결과를 볼 때의 차트 모양. 고른 것은 다음 결과와 새로고침 뒤에도 그대로 둔다. */
export function useChoiceView(): [ChoiceView, (view: ChoiceView) => void] {
  const [view, setView] = useState(read);
  // 교수 화면에서 바꾸면 같은 컴퓨터의 강의실 화면도 따라 바뀐다.
  useEffect(() => {
    const follow = () => setView(read());
    addEventListener('storage', follow);
    addEventListener(CHANGED, follow);
    return () => {
      removeEventListener('storage', follow);
      removeEventListener(CHANGED, follow);
    };
  }, []);
  return [
    view,
    (next) => {
      localStorage.setItem(KEY, next);
      dispatchEvent(new Event(CHANGED));
    },
  ];
}

import { useEffect, useState } from 'react';

export type ChoiceView = 'bar' | 'pie';
const KEY = 'classlive:choice-view';

const read = (): ChoiceView => (localStorage.getItem(KEY) === 'pie' ? 'pie' : 'bar');

/** 고른 차트 모양은 다음 문제와 새로고침 뒤에도 그대로 둔다. */
export function useChoiceView(): [ChoiceView, (view: ChoiceView) => void] {
  const [view, setView] = useState(read);
  // 교수 화면에서 바꾸면 같은 컴퓨터의 강의실 화면도 따라 바뀐다.
  useEffect(() => {
    const follow = () => setView(read());
    addEventListener('storage', follow);
    return () => removeEventListener('storage', follow);
  }, []);
  return [
    view,
    (next) => {
      localStorage.setItem(KEY, next);
      setView(next);
    },
  ];
}

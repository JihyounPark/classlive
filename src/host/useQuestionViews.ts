import { useState } from 'react';
import type { ChoiceView } from '../data';
import { useChoiceView } from './useChoiceView';

const KEY = 'classlive:question-views';

type Views = Record<string, ChoiceView>;

/** 이 창에서 문제마다 고른 모양. 저장이 막혔거나 깨져 있으면 모두 기본 모양으로 본다. */
function read(): Views {
  try {
    const saved: unknown = JSON.parse(sessionStorage.getItem(KEY) ?? '{}');
    if (typeof saved !== 'object' || saved === null) return {};
    return Object.fromEntries(
      Object.entries(saved).filter((entry): entry is [string, ChoiceView] => entry[1] === 'bar' || entry[1] === 'pie'),
    );
  } catch {
    return {};
  }
}

function write(views: Views) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(views));
  } catch {
    // 새로고침하면 기본 모양으로 돌아갈 뿐이다.
  }
}

/** 결과 보기의 차트 모양. 문제마다 따로 고르고, 한꺼번에 바꿀 수도 있다. */
export function useQuestionViews() {
  const [base, setBase] = useChoiceView();
  const [views, setViews] = useState(read);
  const save = (next: Views) => {
    write(next);
    setViews(next);
  };
  return {
    viewOf: (key: string): ChoiceView => views[key] ?? base,
    setView: (key: string, view: ChoiceView) => save({ ...views, [key]: view }),
    /** 앞으로 볼 문제까지 모두 이 모양으로 바꾼다. */
    setAll: (view: ChoiceView) => {
      setBase(view);
      save({});
    },
  };
}

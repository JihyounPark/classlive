import { useState } from 'react';
import type { Library, LibraryQuestion } from '../data';
import { listedQuestions, NO_PICKS } from './pick';

/** 고른 문제와, 이 방에서만 바꾼 풀이 시간 */
export function usePicks(library: Library | null) {
  const [picks, setPicks] = useState(NO_PICKS);
  const [times, setTimes] = useState<Record<string, number | null>>({});
  const listed: LibraryQuestion[] = library
    ? listedQuestions(library, picks).map((question) => {
        const seconds = times[question.id];
        return seconds === undefined ? question : { ...question, seconds };
      })
    : [];
  const picked = listed.filter(({ id }) => !picks.off.includes(id));
  const setTime = (ids: string[], seconds: number | null) =>
    setTimes((old) => ({ ...old, ...Object.fromEntries(ids.map((id) => [id, seconds])) }));
  /** 만들어 둔 문제의 시간을 고쳤으면 그 값을 따른다. */
  const forgetTime = (id: string) =>
    setTimes((old) => Object.fromEntries(Object.entries(old).filter(([key]) => key !== id)));
  return { picks, setPicks, setTime, forgetTime, listed, picked };
}

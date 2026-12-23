import type { Library, LibraryQuestion } from '../data';

/** 고른 순서대로 쌓은 그룹 id와 문제 id */
export type Picks = string[];

export const togglePick = (picks: Picks, id: string): Picks =>
  picks.includes(id) ? picks.filter((old) => old !== id) : [...picks, id];

/** 고른 순서대로 문제를 펼친다. 그룹과 따로 고른 문제가 겹치면 한 번만 넣는다. */
export function pickedQuestions({ questions, groups }: Library, picks: Picks): LibraryQuestion[] {
  const ids = picks.flatMap((id) => groups.find((group) => group.id === id)?.questionIds ?? [id]);
  return [...new Set(ids)].flatMap((id) => questions.find((question) => question.id === id) ?? []);
}

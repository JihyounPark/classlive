import type { Library, LibraryQuestion, QuestionGroup } from '../data';

/** 방에 넣으려고 고른 것 */
export interface Picks {
  /** 고른 그룹. 고른 순서대로 */
  groups: string[];
  /** 낼 문제. 내는 순서대로. 그룹에서 뺀 문제는 없다. */
  ids: string[];
}

export const NO_PICKS: Picks = { groups: [], ids: [] };

const idsIn = ({ groups }: Library, picked: string[]) =>
  new Set(groups.filter((group) => picked.includes(group.id)).flatMap((group) => group.questionIds));

/** 그룹을 고르면 아직 없는 문제를 뒤에 더하고, 풀면 다른 고른 그룹에 없는 문제를 뺀다. */
export function toggleGroup(library: Library, picks: Picks, group: QuestionGroup): Picks {
  if (!picks.groups.includes(group.id)) {
    return {
      groups: [...picks.groups, group.id],
      ids: [...new Set([...picks.ids, ...group.questionIds])],
    };
  }
  const groups = picks.groups.filter((id) => id !== group.id);
  const kept = idsIn(library, groups);
  return {
    groups,
    ids: picks.ids.filter((id) => kept.has(id) || !group.questionIds.includes(id)),
  };
}

export const toggleQuestion = (picks: Picks, id: string): Picks => ({
  ...picks,
  ids: picks.ids.includes(id) ? picks.ids.filter((old) => old !== id) : [...picks.ids, id],
});

export const setOrder = (picks: Picks, ids: string[]): Picks => ({ ...picks, ids });

const find = ({ questions }: Library, ids: Iterable<string>): LibraryQuestion[] =>
  [...ids].flatMap((id) => questions.find((question) => question.id === id) ?? []);

export const pickedQuestions = (library: Library, picks: Picks) => find(library, picks.ids);

/** 고른 그룹에 들어 있지만 이 방에서는 뺀 문제 */
export const droppedQuestions = (library: Library, picks: Picks) =>
  find(library, idsIn(library, picks.groups)).filter((question) => !picks.ids.includes(question.id));

import type { Library, LibraryQuestion, QuestionGroup } from '../data';

/** 방에 넣으려고 고른 것 */
export interface Picks {
  /** 고른 그룹. 고른 순서대로 */
  groups: string[];
  /** 그룹과 상관없이 하나씩 넣은 문제 */
  extras: string[];
  /** 목록에 나온 문제. 내는 순서대로. 체크를 푼 문제도 자리를 지킨다. */
  rows: string[];
  /** 목록에 있지만 체크를 풀어 이 방에는 내지 않는 문제 */
  off: string[];
}

export const NO_PICKS: Picks = { groups: [], extras: [], rows: [], off: [] };

const without = (ids: string[], id: string) => ids.filter((old) => old !== id);

/** 고른 그룹이나 하나씩 넣은 것에 없는 문제는 목록에서 치운다. */
function tidy(library: Library, picks: Picks): Picks {
  const listed = new Set([
    ...picks.extras,
    ...library.groups.filter(({ id }) => picks.groups.includes(id)).flatMap(({ questionIds }) => questionIds),
  ]);
  return {
    ...picks,
    rows: [...new Set([...picks.rows, ...listed])].filter((id) => listed.has(id)),
    off: picks.off.filter((id) => listed.has(id)),
  };
}

/** 그룹을 고르면 아직 없는 문제를 뒤에 더하고, 풀면 그 그룹에만 있던 문제를 치운다. */
export const toggleGroup = (library: Library, picks: Picks, { id }: QuestionGroup): Picks =>
  tidy(library, {
    ...picks,
    groups: picks.groups.includes(id) ? without(picks.groups, id) : [...picks.groups, id],
  });

/** 그룹에 없는 문제를 넣거나 치운다. */
export const toggleExtra = (library: Library, picks: Picks, id: string): Picks =>
  tidy(library, {
    ...picks,
    extras: picks.extras.includes(id) ? without(picks.extras, id) : [...picks.extras, id],
  });

/** 목록의 체크를 풀거나 다시 한다. 문제는 제자리에 남는다. */
export const toggleRow = (picks: Picks, id: string): Picks => ({
  ...picks,
  off: picks.off.includes(id) ? without(picks.off, id) : [...picks.off, id],
});

/** 한 칸 위(-1)나 아래(1)로 옮긴다. */
export function move<T>(items: T[], index: number, by: 1 | -1): T[] {
  const next = [...items];
  const [moved] = next.splice(index, 1);
  next.splice(index + by, 0, moved!);
  return next;
}

const find = ({ questions }: Library, ids: string[]): LibraryQuestion[] =>
  ids.flatMap((id) => questions.find((question) => question.id === id) ?? []);

/** 목록에 나온 문제 전부 */
export const listedQuestions = (library: Library, picks: Picks) => find(library, picks.rows);

/** 이 방에 낼 문제 */
export const pickedQuestions = (library: Library, picks: Picks) =>
  find(library, picks.rows.filter((id) => !picks.off.includes(id)));

/** 고른 그룹에 들어 있지 않아 하나씩 넣을 수 있는 문제 */
export function looseQuestions({ questions, groups }: Library, picks: Picks): LibraryQuestion[] {
  const grouped = new Set(
    groups.filter(({ id }) => picks.groups.includes(id)).flatMap(({ questionIds }) => questionIds),
  );
  return questions.filter(({ id }) => !grouped.has(id));
}

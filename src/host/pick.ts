import type { Library, LibraryQuestion } from '../data';

/** 방에 넣으려고 고른 것 */
export interface Picks {
  /** "문제 고르기"에서 체크해 두고 아직 넣지 않은 문제. 체크한 순서대로 */
  ticked: string[];
  /** "낼 문제 정리"의 목록. 내는 순서대로. 체크를 푼 문제도 자리를 지킨다. */
  rows: string[];
  /** 목록에 있지만 체크를 풀어 이 방에는 내지 않는 문제 */
  off: string[];
}

export const NO_PICKS: Picks = { ticked: [], rows: [], off: [] };

const without = (ids: string[], id: string) => ids.filter((old) => old !== id);
const toggled = (ids: string[], id: string) => (ids.includes(id) ? without(ids, id) : [...ids, id]);

/** 문제 하나를 체크하거나 푼다. 이미 넣은 문제는 고를 수 없다. */
export const tickOne = (picks: Picks, id: string): Picks =>
  picks.rows.includes(id) ? picks : { ...picks, ticked: toggled(picks.ticked, id) };

/** 그룹의 문제 가운데 아직 넣지 않은 것을 모두 체크한다. 모두 체크되어 있으면 푼다. */
export function tickAll(picks: Picks, ids: string[]): Picks {
  const left = ids.filter((id) => !picks.rows.includes(id));
  if (left.every((id) => picks.ticked.includes(id))) {
    return { ...picks, ticked: picks.ticked.filter((id) => !left.includes(id)) };
  }
  return { ...picks, ticked: [...new Set([...picks.ticked, ...left])] };
}

/** 체크한 문제를 낼 문제 목록 끝에 넣는다. */
export const insertTicked = (picks: Picks): Picks => ({
  ...picks,
  rows: [...picks.rows, ...picks.ticked],
  ticked: [],
});

/** 목록의 체크를 풀거나 다시 한다. 문제는 제자리에 남는다. */
export const toggleRow = (picks: Picks, id: string): Picks => ({ ...picks, off: toggled(picks.off, id) });

/** 목록에서 뺀다. "문제 고르기"에서 다시 고를 수 있게 된다. */
export const removeRow = (picks: Picks, id: string): Picks => ({
  ...picks,
  rows: without(picks.rows, id),
  off: without(picks.off, id),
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

/** 어느 그룹에도 들어 있지 않은 문제 */
export function ungroupedQuestions({ questions, groups }: Library): LibraryQuestion[] {
  const grouped = new Set(groups.flatMap(({ questionIds }) => questionIds));
  return questions.filter(({ id }) => !grouped.has(id));
}

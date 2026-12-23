import { expect, test } from 'vitest';
import { parseLibrary } from '../../src/data/firebase/parse';
import {
  droppedQuestions,
  NO_PICKS,
  pickedQuestions,
  setOrder,
  toggleGroup,
  toggleQuestion,
  type Picks,
} from '../../src/host/pick';

const question = (id: string, order: number) => ({
  id,
  data: { kind: 'question', order, type: 'short', text: id, options: [] },
});
const library = parseLibrary([
  question('a', 1),
  question('b', 2),
  question('c', 3),
  { id: 'g', data: { kind: 'group', order: 4, title: '복습', questionIds: ['b', 'a', '지운 문제', 7] } },
  { id: 'room-1234', data: { kind: 'room', order: 5, code: '1234', title: '수업' } },
  { id: '깨진 문제', data: { kind: 'question', order: 6, type: '?', text: 1 } },
  { id: '빈 문서', data: null },
]);

test('보관함을 종류별로 나누고 최근 것부터 놓는다', () => {
  expect(library.questions.map(({ id }) => id)).toEqual(['c', 'b', 'a']);
  expect(library.groups).toEqual([{ id: 'g', title: '복습', questionIds: ['b', 'a'] }]);
  expect(library.rooms).toEqual([{ code: '1234', title: '수업', openedAt: 5 }]);
});

test('그룹에서 일부를 빼고 순서를 바꿔도 저장한 그룹은 그대로다', () => {
  const group = library.groups[0]!;
  const ids = (picks: Picks) => pickedQuestions(library, picks).map(({ id }) => id);
  let picks = toggleGroup(library, toggleQuestion(NO_PICKS, 'a'), group);
  expect(ids(picks)).toEqual(['a', 'b']);
  picks = toggleQuestion(toggleQuestion(picks, 'c'), 'a');
  expect(ids(picks)).toEqual(['b', 'c']);
  expect(droppedQuestions(library, picks).map(({ id }) => id)).toEqual(['a']);
  expect(ids(setOrder(picks, ['c', 'b']))).toEqual(['c', 'b']);
  expect(group.questionIds).toEqual(['b', 'a']);
  // 그룹을 풀면 따로 고른 문제만 남는다.
  expect(ids(toggleGroup(library, picks, group))).toEqual(['c']);
});

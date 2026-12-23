import { expect, test } from 'vitest';
import { parseLibrary } from '../../src/data/firebase/parse';
import { pickedQuestions, togglePick } from '../../src/host/pick';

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

test('고른 순서대로 펼치고 겹치는 문제는 한 번만 넣는다', () => {
  const ids = (picks: string[]) => pickedQuestions(library, picks).map(({ id }) => id);
  expect(ids(['g', 'c', 'a'])).toEqual(['b', 'a', 'c']);
  expect(ids(['a', 'g'])).toEqual(['a', 'b']);
  expect(ids(['없는 것'])).toEqual([]);
  expect(togglePick(togglePick(['a'], 'g'), 'a')).toEqual(['g']);
});
